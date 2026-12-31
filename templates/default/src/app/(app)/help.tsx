import { useRef, useState } from "react";
import Constants from "expo-constants";
import { Observe } from "expo-observe";
import { openURL } from "expo-linking";
import { Column, type TextInputRef, useNativeState } from "@expo/ui";
import { CapsuleRowButton } from "@/components/ui/capsule-row-button";
import { ProminentButton } from "@/components/ui/capsule-button";
import { CapsuleTextField } from "@/components/ui/capsule-text-field";
import { Disclosure } from "@/components/ui/disclosure";
import { HelperText } from "@/components/ui/helper-text";
import { SegmentedToggle, type SegmentedOption } from "@/components/ui/segmented-toggle";
import { SectionLabel } from "@/components/ui/section-label";
import { ErrorText, SuccessText } from "@/components/ui/status-text";
import { ACCOUNT_DELETION_GRACE_MS } from "@/convex/constants";
import { useDiagnosticsRevokedThisLaunch, useShareDiagnostics } from "@/lib/diagnostics";
import { fail, succeed } from "@/lib/form-result";
import { haptics } from "@/lib/haptics";
import { lines } from "@/lib/modifiers";
import { Page } from "@/components/ui/page";

type SupportConfig = {
  issuesUrl?: string;
  email?: string;
};

const support = (Constants.expoConfig?.extra?.support ?? {}) as SupportConfig;
const { issuesUrl } = support;
const GRACE_DAYS = Math.round(ACCOUNT_DELETION_GRACE_MS / (24 * 60 * 60 * 1000));

const FAQ_ITEMS = [
  {
    question: "Can I use the app without an account?",
    answer:
      "Yes. Tap Continue as guest on the sign-in screen. A guest session expires after 7 days away. Create an account any time and your bio and photo move with you.",
  },
  {
    question: "Do the links in emails open the app?",
    answer:
      "Yes. The sign-in, verification and password reset emails have a button that opens the app on the right screen with the code filled in.",
  },
  {
    question: "How do I change my email?",
    answer:
      "Open Profile, edit the email and save. A 6‑digit code goes to the new address, and the change lands once you enter it.",
  },
  {
    question: "How do I change my password?",
    answer:
      "Open Profile, then Change password. It asks for your current password. If you forgot it, sign out and use Forgot password on the sign-in screen.",
  },
  {
    question: "Which devices are signed in?",
    answer:
      "Settings, then Sessions lists every device with an active session. Revoke any of them from there.",
  },
  {
    question: "How do I turn off haptics or animations?",
    answer:
      "Haptics are in Settings, then Preferences. For animations, turn on Reduce Motion in your phone's accessibility settings, or Remove animations on Android, and the app follows it.",
  },
  {
    question: "How do I delete my account?",
    answer: `Settings, then Delete account. Your face, fingerprint or passcode confirms it. You have ${GRACE_DAYS} days to sign back in and restore it. After that it's permanent.`,
  },
];

type Rating = "none" | "1" | "2" | "3" | "4" | "5";

const RATING_OPTIONS: SegmentedOption<Rating>[] = [
  { value: "none", label: "None" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
  { value: "5", label: "5" },
];

const RATING_SCALE = { min: 1, max: 5 };

async function tryOpenURL(url: string): Promise<boolean> {
  try {
    await openURL(url);
    return true;
  } catch {
    return false;
  }
}

async function sendFeedback(message: string, rating: Rating): Promise<void> {
  Observe.reportFeedback({
    id: "help",
    ...(message ? { message } : {}),
    ...(rating === "none" ? {} : { rating: Number(rating), scale: RATING_SCALE }),
  });
  await Observe.dispatchEvents().catch(() => {});
  succeed("Feedback sent. Thank you");
}

function FeedbackForm() {
  const field = useRef<TextInputRef>(null);
  const messageState = useNativeState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState<Rating>("none");
  const shareDiagnostics = useShareDiagnostics();
  const revokedThisLaunch = useDiagnosticsRevokedThisLaunch();
  const canReport = shareDiagnostics && !revokedThisLaunch;
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const trimmed = message.trim();
  const canSend = canReport && !isSending && (trimmed.length > 0 || rating !== "none");

  const submit = async () => {
    if (!canSend) return;
    field.current?.blur();
    setIsSending(true);
    setSent(false);
    await sendFeedback(trimmed, rating);
    messageState.set("");
    setMessage("");
    setRating("none");
    setIsSending(false);
    setSent(true);
  };

  return (
    <Column spacing={8} style={{ width: "100%" }}>
      <SectionLabel>SEND FEEDBACK</SectionLabel>
      <CapsuleTextField
        ref={field}
        value={messageState}
        placeholder="What's working, and what isn't?"
        onChangeText={(next) => {
          setMessage(next);
          setSent(false);
        }}
        multiline
        maxLength={4096}
        editable={!isSending && canReport}
        returnKeyType="done"
        accessibilityLabel="Feedback"
        hint="Describe what you like or what went wrong"
        modifiers={[lines(3, 6)]}
      />
      <SectionLabel>RATING (OPTIONAL)</SectionLabel>
      <SegmentedToggle
        value={rating}
        options={RATING_OPTIONS}
        onChange={(next) => {
          setRating(next);
          setSent(false);
        }}
        accessibilityLabel="Rating from 1 to 5"
      />
      <ProminentButton
        label={isSending ? "Sending..." : "Send feedback"}
        onPress={submit}
        disabled={!canSend}
      />
      {sent ? <SuccessText>Thanks. Your feedback is on its way.</SuccessText> : null}
      <HelperText style={{ paddingHorizontal: 8 }}>
        {!shareDiagnostics
          ? "Feedback is sent with diagnostics. Turn on Share Diagnostics in Privacy to send it."
          : revokedThisLaunch
            ? "Feedback resumes the next time you open the app."
            : "Feedback goes to the developer with the app version and device model. Leave out personal details."}
      </HelperText>
    </Column>
  );
}

export default function HelpScreen() {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [linkError, setLinkError] = useState<string | null>(null);
  const raiseLinkError = (message: string) => setLinkError(fail(message).error);
  const toggleExpanded = (question: string, next: boolean) => {
    haptics.selection();
    setExpanded((m) => ({ ...m, [question]: next }));
  };

  const handleOpenIssues = async () => {
    if (!issuesUrl) return;
    setLinkError(null);
    if (!(await tryOpenURL(issuesUrl))) raiseLinkError("Couldn't open the issues page.");
  };

  const handleOpenEmail = async () => {
    if (!support.email) return;
    setLinkError(null);
    const url = `mailto:${support.email}?subject=${encodeURIComponent("App Support")}`;
    if (!(await tryOpenURL(url))) {
      raiseLinkError(`No email app configured. Contact ${support.email} directly.`);
    }
  };

  return (
    <Page top={24} spacing={12} anchored={false}>
      {linkError ? <ErrorText>{linkError}</ErrorText> : null}

      {(support.email || issuesUrl) && (
        <Column spacing={8} style={{ width: "100%" }}>
          {support.email ? (
            <CapsuleRowButton
              label="Email Support"
              hint="Opens a new message in your email app"
              systemImage="envelope.fill"
              onPress={handleOpenEmail}
            />
          ) : null}
          {issuesUrl ? (
            <CapsuleRowButton
              label="Report an Issue"
              hint="Opens the issue tracker in your browser"
              systemImage="exclamationmark.bubble.fill"
              onPress={handleOpenIssues}
            />
          ) : null}
        </Column>
      )}

      <Column spacing={8} style={{ width: "100%" }}>
        <SectionLabel>FREQUENTLY ASKED</SectionLabel>
        {FAQ_ITEMS.map((item) => (
          <Disclosure
            key={item.question}
            label={item.question}
            isOpen={!!expanded[item.question]}
            onOpenChange={(next) => toggleExpanded(item.question, next)}
          >
            {item.answer}
          </Disclosure>
        ))}
      </Column>

      <FeedbackForm />
    </Page>
  );
}
