import { useState } from "react";
import Constants from "expo-constants";
import { Observe } from "expo-observe";
import { Stack } from "expo-router";
import { openURL, canOpenURL } from "expo-linking";
import {
  Host,
  ScrollView,
  VStack,
  Text,
  TextField,
  DisclosureGroup,
  useNativeState,
} from "@expo/ui/swift-ui";
import {
  accessibilityHint,
  accessibilityLabel,
  background,
  disabled,
  foregroundStyle,
  frame,
  lineLimit,
  multilineTextAlignment,
  padding,
  scrollDismissesKeyboard,
  shapes,
  submitLabel,
  textFieldStyle,
} from "@expo/ui/swift-ui/modifiers";
import { useDynamicFont } from "@/lib/dynamic-font";
import { ContentUnavailable } from "@/components/ui/content-unavailable";
import { CapsuleRowButton } from "@/components/ui/capsule-row-button";
import { ProminentButton } from "@/components/ui/capsule-button";
import { HelperText } from "@/components/ui/helper-text";
import { SegmentedToggle } from "@/components/ui/segmented-toggle";
import { SectionLabel } from "@/components/ui/section-label";
import { TouchTarget } from "@/constants/layout";

import { ErrorText, SuccessText } from "@/components/ui/status-text";
import { ACCOUNT_DELETION_GRACE_MS } from "@/convex/constants";
import { useDiagnosticsRevokedThisLaunch, useShareDiagnostics } from "@/lib/diagnostics";
import { fail, succeed } from "@/lib/form-result";
import { haptics } from "@/lib/haptics";
import { Colors } from "@/constants/theme";

type SupportConfig = {
  githubUrl?: string;
  issuesUrl?: string;
  email?: string;
};

const support = (Constants.expoConfig?.extra?.support ?? {}) as SupportConfig;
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
      "Yes. The sign-in, verification and password reset emails have an Open in app button. It lands on the right screen with the code filled in.",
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
    answer: "Settings, then Preferences. Theme, reduced motion and haptics are all there.",
  },
  {
    question: "How do I delete my account?",
    answer: `Settings, then Delete account. Face ID or your passcode confirms it. You have ${GRACE_DAYS} days to sign back in and restore it. After that it's permanent.`,
  },
];

type Rating = "none" | "1" | "2" | "3" | "4" | "5";

const RATING_OPTIONS: { value: Rating; label: string }[] = [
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

function useFeedbackDraft() {
  const messageState = useNativeState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState<Rating>("none");
  return { messageState, message, setMessage, rating, setRating };
}

function FeedbackForm({ draft }: { draft: ReturnType<typeof useFeedbackDraft> }) {
  const { messageState, message, setMessage, rating, setRating } = draft;
  const dfont = useDynamicFont();
  const shareDiagnostics = useShareDiagnostics();
  const revokedThisLaunch = useDiagnosticsRevokedThisLaunch();
  const canReport = shareDiagnostics && !revokedThisLaunch;
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const trimmed = message.trim();
  const canSend = canReport && !isSending && (trimmed.length > 0 || rating !== "none");

  const submit = async () => {
    if (!canSend) return;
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
    <VStack spacing={8} alignment="leading" modifiers={[frame({ maxWidth: Infinity })]}>
      <SectionLabel>SEND FEEDBACK</SectionLabel>
      <TextField
        text={messageState}
        placeholder="What's working, and what isn't?"
        onTextChange={(next) => {
          setMessage(next);
          setSent(false);
        }}
        axis="vertical"
        modifiers={[
          textFieldStyle("plain"),
          padding({ horizontal: 16, vertical: 12 }),
          frame({ maxWidth: Infinity }),
          background(
            Colors.muted,
            shapes.roundedRectangle({ cornerRadius: 20, roundedCornerStyle: "continuous" }),
          ),
          dfont({ size: 16 }),
          lineLimit({ min: 3, max: 6 }),
          disabled(isSending || !canReport),
          submitLabel("done"),
          accessibilityLabel("Feedback"),
          accessibilityHint("Describe what you like or what went wrong"),
        ]}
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
      <HelperText modifiers={[padding({ horizontal: 8 })]}>
        {!shareDiagnostics
          ? "Feedback is sent with diagnostics. Turn on Share Diagnostics in Privacy to send it."
          : revokedThisLaunch
            ? "Feedback resumes the next time you open the app."
            : "Feedback goes to the developer with the app version and device model. Leave out personal details."}
      </HelperText>
    </VStack>
  );
}

export default function HelpScreen() {
  const dfont = useDynamicFont();
  const [searchText, setSearchText] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [linkError, setLinkError] = useState<string | null>(null);
  const feedbackDraft = useFeedbackDraft();
  const raiseLinkError = (message: string) => setLinkError(fail(message).error);
  const toggleExpanded = (question: string, next: boolean) => {
    haptics.selection();
    setExpanded((m) => ({ ...m, [question]: next }));
  };

  const filteredFaq = searchText
    ? FAQ_ITEMS.filter(
        (item) =>
          item.question.toLowerCase().includes(searchText.toLowerCase()) ||
          item.answer.toLowerCase().includes(searchText.toLowerCase()),
      )
    : FAQ_ITEMS;

  const issuesUrl = support.issuesUrl || support.githubUrl;

  const handleOpenIssues = async () => {
    if (!issuesUrl) return;
    setLinkError(null);
    if (!(await tryOpenURL(issuesUrl))) raiseLinkError("Couldn't open the issues page.");
  };

  const handleOpenEmail = async () => {
    if (!support.email) return;
    setLinkError(null);
    const url = `mailto:${support.email}?subject=${encodeURIComponent("App Support")}`;
    if (!(await canOpenURL(url)) || !(await tryOpenURL(url))) {
      raiseLinkError(`No email app configured. Contact ${support.email} directly.`);
    }
  };

  return (
    <>
      <Stack.SearchBar
        placeholder="Search help..."
        onChangeText={(e) => setSearchText(e.nativeEvent.text)}
        hideWhenScrolling
      />
      {support.email ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            icon="envelope.fill"
            onPress={handleOpenEmail}
            tintColor={Colors.primary}
            accessibilityLabel="Email support"
          />
        </Stack.Toolbar>
      ) : null}
      <Host seedColor={Colors.primary} style={{ flex: 1, backgroundColor: Colors.background }}>
        <ScrollView modifiers={[scrollDismissesKeyboard("interactively")]}>
          <VStack
            spacing={12}
            alignment="leading"
            modifiers={[padding({ horizontal: 24, top: 24, bottom: 40 })]}
          >
            {linkError ? <ErrorText>{linkError}</ErrorText> : null}

            {(support.email || issuesUrl) && (
              <VStack spacing={8} modifiers={[frame({ maxWidth: Infinity })]}>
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
              </VStack>
            )}

            {filteredFaq.length === 0 ? (
              <ContentUnavailable
                title="No results"
                systemImage="magnifyingglass"
                description="Try a different search term"
              />
            ) : (
              <VStack spacing={8} alignment="leading" modifiers={[frame({ maxWidth: Infinity })]}>
                <SectionLabel>FREQUENTLY ASKED</SectionLabel>
                {filteredFaq.map((item) => (
                  <VStack
                    key={item.question}
                    alignment="leading"
                    modifiers={[
                      frame({ maxWidth: Infinity }),
                      padding({ horizontal: 20, vertical: 4 }),
                      background(
                        Colors.muted,
                        shapes.roundedRectangle({
                          cornerRadius: 20,
                          roundedCornerStyle: "continuous",
                        }),
                      ),
                    ]}
                  >
                    <DisclosureGroup
                      isExpanded={!!expanded[item.question]}
                      onIsExpandedChange={(v) => toggleExpanded(item.question, v)}
                      modifiers={[
                        frame({ minHeight: TouchTarget.min }),
                        dfont({ size: 16, weight: "medium" }),
                      ]}
                    >
                      <DisclosureGroup.Label>
                        <Text
                          modifiers={[
                            multilineTextAlignment("leading"),
                            frame({ maxWidth: Infinity, alignment: "leading" }),
                          ]}
                        >
                          {item.question}
                        </Text>
                      </DisclosureGroup.Label>
                      <Text
                        modifiers={[
                          dfont({ size: 14 }),
                          foregroundStyle(Colors.mutedForeground),
                          padding({ vertical: 8 }),
                          frame({ maxWidth: Infinity, alignment: "leading" }),
                        ]}
                      >
                        {item.answer}
                      </Text>
                    </DisclosureGroup>
                  </VStack>
                ))}
              </VStack>
            )}

            {searchText ? null : <FeedbackForm draft={feedbackDraft} />}
          </VStack>
        </ScrollView>
      </Host>
    </>
  );
}
