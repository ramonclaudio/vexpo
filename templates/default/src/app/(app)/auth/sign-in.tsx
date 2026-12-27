import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useQuery } from "convex/react";
import { Host, ScrollView, VStack, Button, Text, useNativeState } from "@expo/ui/swift-ui";
import { scheduleOnRN } from "react-native-worklets";
import {
  autocorrectionDisabled,
  foregroundStyle,
  buttonStyle,
  defaultScrollAnchorForRole,
  disabled,
  keyboardType,
  onSubmit as onSubmitModifier,
  submitLabel,
  textContentType,
  textInputAutocapitalization,
  padding,
  frame,
  contentShape,
  shapes,
  scrollDismissesKeyboard,
  scrollPosition,
  scrollTargetLayout,
  id,
  accessibilityAddTraits,
  accessibilityLabel,
  accessibilityHint,
  lineLimit,
} from "@expo/ui/swift-ui/modifiers";
import { useDynamicFont } from "@/lib/dynamic-font";
import { TouchTarget } from "@/constants/layout";

import { api } from "@/convex/_generated/api";
import { authClient } from "@/lib/auth-client";
import { holdClaimPassword, releaseClaimPassword } from "@/lib/claim-password";
import { maskUsername } from "@/lib/masks";
import {
  firstError,
  forgotPasswordSchema,
  signInEmailSchema,
  signInUsernameSchema,
} from "@/lib/schemas";
import BrandIcon from "@/components/ui/brand-icon";
import { ProminentButton, SecondaryButton } from "@/components/ui/capsule-button";
import { OtpVerification, type OtpFlow } from "@/components/auth/otp-verification";
import { CapsuleTextField } from "@/components/ui/capsule-text-field";
import { GuestOptions } from "@/components/auth/guest-options";
import { TwoFactorChallenge } from "@/components/auth/two-factor-challenge";
import { PasswordField, type PasswordFieldRef } from "@/components/auth/password-field";
import { AuthModeToggle } from "@/components/auth/auth-mode-toggle";
import { SegmentedToggle } from "@/components/ui/segmented-toggle";
import { ErrorText } from "@/components/ui/status-text";
import { lastSignIn, logSignIn, type AuthMethod } from "@/lib/events";
import { UNEXPECTED_ERROR, fail, succeed } from "@/lib/form-result";
import { recordOtpRequest, wasOtpRequested } from "@/lib/otp-requests";
import { Colors } from "@/constants/theme";
import { useAppleAuth } from "@/hooks/use-apple-auth";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { useGuestSignIn } from "@/hooks/use-guest-sign-in";
import { usePasskeySignIn } from "@/hooks/use-passkey-sign-in";
import { AppleButton } from "@/components/auth/apple-button";
import { HelperText } from "@/components/ui/helper-text";
import { LabeledField } from "@/components/ui/labeled-field";

type SignInState = { error?: string };
const initialState: SignInState = {};

type SignInMethod = "email" | "username" | "otp";
type SignInAction = SignInMethod | "apple" | "guest" | "passkey";

const NOT_VERIFIED = "EMAIL_NOT_VERIFIED";

async function emailSignIn(
  email: string,
  password: string,
  wasGuest: boolean,
): Promise<SignInState & { unverified?: boolean; twoFactor?: boolean }> {
  try {
    const response = await authClient.signIn.email({ email, password });
    if (response.error) {
      if (response.error.code === NOT_VERIFIED) return { unverified: true };
      return fail(response.error.message ?? "Invalid email or password");
    }
    if ("twoFactorRedirect" in response.data) return { twoFactor: true };
    logSignIn("email", wasGuest);
    succeed("Signed in");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

async function sendEmailVerification(email: string): Promise<SignInState> {
  try {
    const sent = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "email-verification",
    });
    if (sent.error) {
      return fail(
        "Your email still needs verifying, and the code wouldn't send. Wait a minute and try again.",
      );
    }
    recordOtpRequest(email, "email-verification");
    succeed("Verification code sent");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

async function usernameSignIn(
  username: string,
  password: string,
  wasGuest: boolean,
): Promise<SignInState & { twoFactor?: boolean }> {
  try {
    const response = await authClient.signIn.username({ username, password });
    if (response.error) {
      if (response.error.code === NOT_VERIFIED) {
        return fail(
          "This account still needs its email verified. Sign in with your email address and we'll send a new code.",
        );
      }
      return fail(response.error.message ?? "Invalid username or password");
    }
    if (response.data && "twoFactorRedirect" in response.data) return { twoFactor: true };
    logSignIn("username", wasGuest);
    succeed("Signed in");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

async function sendSignInCode(email: string): Promise<SignInState> {
  try {
    const response = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
    if (response.error) {
      return fail(response.error.message ?? "Failed to send sign-in code");
    }
    recordOtpRequest(email, "sign-in");
    succeed("Sign-in code sent");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

const LAST_USED: Record<AuthMethod, string> = {
  email: "You last signed in with your email.",
  username: "You last signed in with your username.",
  otp: "You last signed in with an email code.",
  apple: "You last signed in with Apple.",
  passkey: "You last signed in with a passkey.",
};

type MethodOption = { value: SignInMethod; label: string };

function methodOptions(emailFeatures: boolean): MethodOption[] {
  const base: MethodOption[] = [
    { value: "email", label: "Email" },
    { value: "username", label: "Username" },
  ];
  return emailFeatures ? [...base, { value: "otp", label: "Email OTP" }] : base;
}

function ForgotPasswordLink() {
  const router = useRouter();
  const dfont = useDynamicFont();
  return (
    <Button
      label="Forgot password?"
      modifiers={[
        buttonStyle("plain"),
        foregroundStyle(Colors.mutedForeground),
        dfont({ size: 13 }),
        frame({ minHeight: TouchTarget.min }),
        contentShape(shapes.rectangle()),
      ]}
      onPress={() => {
        router.push("/auth/forgot-password");
      }}
    />
  );
}

type LinkParams = { email?: string; otp?: string; flow?: string };

type Verification = { email: string; flow: OtpFlow; code: string };

function linkPrefill(link: LinkParams): Verification | null {
  if (!link.email || !link.otp) return null;
  const flow: OtpFlow = link.flow === "verify-email" ? "verify-email" : "sign-in";
  if (!wasOtpRequested(link.email, flow === "verify-email" ? "email-verification" : "sign-in")) {
    return null;
  }
  return { email: link.email, flow, code: link.otp };
}

export default function SignInScreen() {
  const dfont = useDynamicFont();
  const link = useLocalSearchParams<LinkParams>();

  const [signInMethod, setSignInMethod] = useState<SignInMethod>("email");
  const [emailValue, setEmailValue] = useState("");
  const usernameFieldState = useNativeState("");
  const [usernameValue, setUsernameValue] = useState("");
  const [password, setPassword] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [verification, setVerification] = useState<Verification | null>(null);
  const [twoFactorFor, setTwoFactorFor] = useState<AuthMethod | null>(null);
  const [lastAction, setLastAction] = useState<SignInAction | null>(null);
  const [lastUsed] = useState(lastSignIn.get);
  const passwordRef = useRef<PasswordFieldRef>(null);
  const scrollTarget = useNativeState<string | null>(null);
  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", () => scrollTarget.set("field-password"));
    const hidden = Keyboard.addListener("keyboardDidHide", () => scrollTarget.set(null));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [scrollTarget]);

  const resetForm = () => {
    setLastAction(null);
    setEmailValue("");
    usernameFieldState.set("");
    setUsernameValue("");
    setPassword("");
    setOtpEmail("");
  };

  const start = (action: SignInAction, run: () => void) => {
    setLastAction(action);
    startTransition(run);
  };

  const linkKey = [link.email, link.otp, link.flow].join("\u0000");
  const [seenLinkKey, setSeenLinkKey] = useState<string | null>(null);
  if (linkKey !== seenLinkKey) {
    setSeenLinkKey(linkKey);
    const prefill = linkPrefill(link);
    if (prefill) setVerification(prefill);
  }

  const apple = useAppleAuth({ successMessage: "Signed in with Apple" });
  const providers = useQuery(api.auth.getEnabledProviders);
  const showApple = apple.available && providers?.apple === true;
  const emailFeatures = providers?.emailFeatures === true;
  const isOtp = signInMethod === "otp";
  const { isGuest, hasAccount } = useAuthStatus();
  const guest = useGuestSignIn();
  const passkey = usePasskeySignIn();
  const showGuest = providers?.guest === true && !isGuest;
  const subtitle = isGuest
    ? "Sign in and everything you did as a guest comes with you."
    : isOtp
      ? "We'll email you a 6‑digit code. No password needed."
      : "Enter your credentials to access your account.";

  const startEmailVerification = async (email: string): Promise<SignInState> => {
    const sent = await sendEmailVerification(email);
    if (sent.error) return sent;
    setVerification({ email, flow: "verify-email", code: "" });
    return {};
  };

  const [emailState, signInWithEmail, isEmailPending] = useActionState<SignInState, void>(
    async () => {
      const parsed = signInEmailSchema.safeParse({ email: emailValue, password });
      if (!parsed.success) {
        return fail(firstError(parsed)!);
      }
      const result = await emailSignIn(parsed.data.email, parsed.data.password, isGuest);
      if (result.unverified) {
        holdClaimPassword(parsed.data.email, parsed.data.password);
        return await startEmailVerification(parsed.data.email);
      }
      if (result.twoFactor) setTwoFactorFor("email");
      return result;
    },
    initialState,
  );

  const [usernameState, signInWithUsername, isUsernamePending] = useActionState<SignInState, void>(
    async () => {
      const parsed = signInUsernameSchema.safeParse({ username: usernameValue, password });
      if (!parsed.success) {
        return fail(firstError(parsed)!);
      }
      const result = await usernameSignIn(parsed.data.username, parsed.data.password, isGuest);
      if (result.twoFactor) setTwoFactorFor("username");
      return result;
    },
    initialState,
  );

  const [otpRequestState, sendSignInOtp, isSendingOtp] = useActionState<SignInState, void>(
    async () => {
      const parsed = forgotPasswordSchema.safeParse({ email: otpEmail });
      if (!parsed.success) {
        return fail(firstError(parsed)!);
      }
      const sent = await sendSignInCode(parsed.data.email);
      if (sent.error) return sent;
      setVerification({ email: parsed.data.email, flow: "sign-in", code: "" });
      return {};
    },
    initialState,
  );

  const errors: Record<SignInAction, string | undefined> = {
    email: emailState.error,
    username: usernameState.error,
    otp: otpRequestState.error,
    apple: apple.error,
    guest: guest.error,
    passkey: passkey.error,
  };
  const error = lastAction ? errors[lastAction] : undefined;
  const isLoading = [
    isEmailPending,
    isUsernamePending,
    isSendingOtp,
    apple.isPending,
    passkey.isPending,
    guest.isPending,
    hasAccount,
  ].some(Boolean);

  if (verification) {
    return (
      <OtpVerification
        key={verification.code}
        email={verification.email}
        flow={verification.flow}
        initialOtp={verification.code}
        onBack={() => {
          setVerification(null);
          releaseClaimPassword();
          resetForm();
        }}
      />
    );
  }

  if (twoFactorFor) {
    return (
      <TwoFactorChallenge
        method={twoFactorFor}
        onBack={() => {
          setTwoFactorFor(null);
          resetForm();
        }}
      />
    );
  }

  const onSubmit = () => {
    if (signInMethod === "email") return start("email", signInWithEmail);
    if (signInMethod === "username") return start("username", signInWithUsername);
    return start("otp", sendSignInOtp);
  };

  const primaryLabel = isOtp
    ? isSendingOtp
      ? "Sending..."
      : "Send code"
    : isEmailPending || isUsernamePending
      ? "Signing in..."
      : "Sign in";

  return (
    <Host seedColor={Colors.primary} style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScrollView
        modifiers={[
          scrollDismissesKeyboard("interactively"),
          scrollPosition(scrollTarget, { anchor: "bottom" }),
          defaultScrollAnchorForRole("center", "sizeChanges"),
        ]}
      >
        <VStack
          spacing={20}
          alignment="leading"
          modifiers={[padding({ horizontal: 24, top: 60, bottom: 40 }), scrollTargetLayout()]}
        >
          <BrandIcon />

          <VStack spacing={6} alignment="leading">
            <Text
              modifiers={[
                dfont({ size: 28, weight: "bold" }),
                accessibilityAddTraits(["isHeader"]),
              ]}
            >
              Sign in
            </Text>
            <Text
              modifiers={[
                dfont({ size: 16 }),
                foregroundStyle(Colors.mutedForeground),
                lineLimit({ min: 2, max: 10 }),
              ]}
            >
              {subtitle}
            </Text>
          </VStack>

          <AuthModeToggle current="sign-in" />

          <SegmentedToggle
            accessibilityLabel="Sign-in method"
            value={signInMethod}
            options={methodOptions(emailFeatures)}
            disabled={isLoading}
            onChange={(value) => {
              setSignInMethod(value as SignInMethod);
              resetForm();
            }}
          />

          {lastUsed && <HelperText>{LAST_USED[lastUsed]}</HelperText>}

          {error && <ErrorText>{error}</ErrorText>}

          {signInMethod === "email" && (
            <>
              <LabeledField label="Email">
                <CapsuleTextField
                  placeholder="you@example.com"
                  onTextChange={setEmailValue}
                  onSubmit={() => passwordRef.current?.focus()}
                  modifiers={[
                    keyboardType("email-address"),
                    autocorrectionDisabled(),
                    textInputAutocapitalization("never"),
                    textContentType("username"),
                    disabled(isLoading),
                    submitLabel("next"),
                    accessibilityLabel("Email address"),
                    accessibilityHint("Enter the email address for your account"),
                  ]}
                />
              </LabeledField>
              <LabeledField label="Password" modifiers={[id("field-password")]}>
                <PasswordField
                  ref={passwordRef}
                  onTextChange={setPassword}
                  onSubmit={() => start("email", signInWithEmail)}
                  disabled={isLoading}
                  accessibilityLabel="Password"
                />
              </LabeledField>
              {emailFeatures && <ForgotPasswordLink />}
            </>
          )}

          {signInMethod === "username" && (
            <>
              <LabeledField label="Username">
                <CapsuleTextField
                  text={usernameFieldState}
                  placeholder="johndoe"
                  onTextChange={(text) => {
                    "worklet";
                    const next = maskUsername(text);
                    usernameFieldState.set(next);
                    scheduleOnRN(setUsernameValue, next);
                  }}
                  onSubmit={() => passwordRef.current?.focus()}
                  modifiers={[
                    keyboardType("ascii-capable"),
                    autocorrectionDisabled(),
                    textInputAutocapitalization("never"),
                    textContentType("username"),
                    disabled(isLoading),
                    submitLabel("next"),
                    accessibilityLabel("Username"),
                    accessibilityHint("Enter the username for your account"),
                  ]}
                />
              </LabeledField>
              <LabeledField label="Password" modifiers={[id("field-password")]}>
                <PasswordField
                  ref={passwordRef}
                  onTextChange={setPassword}
                  onSubmit={() => start("username", signInWithUsername)}
                  disabled={isLoading}
                  accessibilityLabel="Password"
                />
              </LabeledField>
              {emailFeatures && <ForgotPasswordLink />}
            </>
          )}

          {signInMethod === "otp" && (
            <LabeledField label="Email">
              <CapsuleTextField
                placeholder="you@example.com"
                onTextChange={setOtpEmail}
                modifiers={[
                  keyboardType("email-address"),
                  autocorrectionDisabled(),
                  textInputAutocapitalization("never"),
                  textContentType("username"),
                  onSubmitModifier(() => start("otp", sendSignInOtp)),
                  disabled(isLoading),
                  submitLabel("send"),
                  accessibilityLabel("Email address"),
                  accessibilityHint("Enter the email address for your account"),
                ]}
              />
            </LabeledField>
          )}

          <ProminentButton
            label={primaryLabel}
            onPress={onSubmit}
            disabled={isLoading}
          />

          {!isOtp && providers?.passkeys === true && (
            <SecondaryButton
              label={passkey.isPending ? "Waiting for your passkey..." : "Sign in with a passkey"}
              onPress={() => start("passkey", passkey.signIn)}
              disabled={isLoading}
              inputLabels={["Sign in with a passkey", "Passkey"]}
            />
          )}

          {!isOtp && showApple && (
            <AppleButton
              type={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              onPress={() => start("apple", apple.signIn)}
              disabled={isLoading}
            />
          )}

          <GuestOptions
            screen="sign-in"
            showGuest={showGuest}
            isGuest={isGuest}
            isLoading={isLoading}
            guest={{
              ...guest,
              signIn: () => {
                setLastAction("guest");
                guest.signIn();
              },
            }}
          />
        </VStack>
      </ScrollView>
    </Host>
  );
}
