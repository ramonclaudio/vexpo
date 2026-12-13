import type { GenericCtx } from "@convex-dev/better-auth";
import { requireRunMutationCtx } from "@convex-dev/better-auth/utils";
import { Resend, vOnEmailEventArgs } from "@convex-dev/resend";
import { v } from "convex/values";

import { components, internal } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import { OTP_EXPIRY_MINUTES } from "./constants";
import type { AppLinkPath } from "./constants";
import { env } from "./env";

const testMode = process.env.RESEND_TEST_MODE !== "false";

if (testMode && env.requireEmailVerification) {
  console.error(
    "[resend] RESEND_TEST_MODE is on while REQUIRE_EMAIL_VERIFICATION is set: " +
      "auth emails are logged to this console, not sent. " +
      "Set RESEND_TEST_MODE=false on this deployment so verification and password reset work.",
  );
}

export const resend: Resend = new Resend(components.resend, {
  testMode,
  onEmailEvent: internal.email.handleEmailEvent,
});

const ACTIONABLE_FAILURE_EVENTS = new Set(["email.bounced", "email.complained", "email.failed"]);

export const handleEmailEvent = internalMutation({
  args: vOnEmailEventArgs,
  returns: v.null(),
  handler: async (_ctx, args) => {
    if (ACTIONABLE_FAILURE_EVENTS.has(args.event.type)) {
      console.warn(`[resend] ${args.event.type} for email ${args.id}`, args.event.data);
    }
    return null;
  },
});

type OTPType = "sign-in" | "email-verification" | "forget-password" | "change-email";

const OPEN_IN_APP: Record<OTPType, { path: AppLinkPath; flow?: string } | null> = {
  "sign-in": { path: "/sign-in" },
  "email-verification": { path: "/sign-in", flow: "verify-email" },
  "forget-password": { path: "/reset-password" },
  "change-email": null,
};

const EXPIRY_NOTE = `This code expires in ${OTP_EXPIRY_MINUTES} minutes.`;

function appLink(type: OTPType, email: string, otp: string): string | null {
  const target = OPEN_IN_APP[type];
  if (!target) return null;
  const url = new URL(target.path, env.convexSiteUrl);
  if (target.flow) url.searchParams.set("flow", target.flow);
  url.searchParams.set("email", email);
  url.searchParams.set("otp", otp);
  return url.href;
}

const OTP_COPY: Record<OTPType, { subject: string; heading: string; body: string }> = {
  "sign-in": {
    subject: "Your sign-in code",
    heading: "Sign in",
    body: "Use this code to sign in.",
  },
  "email-verification": {
    subject: "Verify your email",
    heading: "Verify your email",
    body: "Enter this code to confirm your email address.",
  },
  "forget-password": {
    subject: "Reset your password",
    heading: "Reset your password",
    body: "Use this code to reset your password. Ignore this email if you didn't request it.",
  },
  "change-email": {
    subject: "Confirm your new email",
    heading: "Confirm your new email",
    body: "Enter this code to confirm the email change.",
  },
};

export async function sendAuthOTP(
  ctx: GenericCtx<DataModel>,
  { email, otp, type }: { email: string; otp: string; type: OTPType },
) {
  const link = appLink(type, email, otp);
  if (testMode) {
    console.log(`[otp] ${type} for ${email}: ${otp}${link ? ` ${link}` : ""}`);
    return;
  }

  const { subject, heading, body } = OTP_COPY[type];
  const openInApp = link ? `\n\nOpen in ${env.appName}: ${link}` : "";
  await resend.sendEmail(requireRunMutationCtx(ctx), {
    from: `${env.appName} <${env.email.from}>`,
    to: email,
    subject: `${env.appName}: ${subject} (${otp})`,
    html: renderHtml(heading, body, otp, link),
    text: `${heading}\n\n${body}\n\nCode: ${otp}${openInApp}\n\n${EXPIRY_NOTE}`,
  });
}

export async function sendExistingAccountNotice(ctx: GenericCtx<DataModel>, email: string) {
  if (testMode) {
    console.log(`[auth] sign-up attempted for existing account ${email}`);
    return;
  }
  const heading = "You already have an account";
  const body = `Someone tried to create a new ${env.appName} account with this email. If it was you, sign in instead, or reset your password if you forgot it. Otherwise you can ignore this email.`;
  await resend.sendEmail(requireRunMutationCtx(ctx), {
    from: `${env.appName} <${env.email.from}>`,
    to: email,
    subject: `${env.appName}: ${heading}`,
    html: `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:32px;color:#111"><h1 style="font-size:20px;margin:0 0 16px">${heading}</h1><p style="margin:0">${body}</p></body></html>`,
    text: `${heading}\n\n${body}`,
  });
}

function renderHtml(heading: string, body: string, otp: string, link: string | null): string {
  const button = link
    ? `<a href="${link}" style="display:block;margin:24px 0 0;padding:14px;background:#111;color:#fff;border-radius:8px;text-align:center;text-decoration:none;font-weight:600">Open in ${env.appName}</a>`
    : "";
  return `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:32px;color:#111"><h1 style="font-size:20px;margin:0 0 16px">${heading}</h1><p style="margin:0 0 24px">${body}</p><div style="font-size:28px;letter-spacing:6px;font-weight:600;padding:16px;background:#f5f5f5;border-radius:8px;text-align:center">${otp}</div>${button}<p style="margin:24px 0 0;color:#666;font-size:13px">${EXPIRY_NOTE}</p></body></html>`;
}
