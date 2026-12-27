import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { ColorValue } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import { useQuery } from "convex/react";
import {
  Host,
  ScrollView,
  VStack,
  HStack,
  Text,
  Image,
  useNativeState,
  type TextFieldRef,
} from "@expo/ui/swift-ui";
import {
  autocorrectionDisabled,
  foregroundStyle,
  defaultScrollAnchorForRole,
  disabled,
  keyboardType,
  submitLabel,
  textContentType,
  textInputAutocapitalization,
  padding,
  scrollDismissesKeyboard,
  accessibilityAddTraits,
  accessibilityHidden,
  accessibilityLabel,
  accessibilityHint,
  id,
  scrollPosition,
  scrollTargetLayout,
  lineLimit,
} from "@expo/ui/swift-ui/modifiers";
import { useDynamicFont } from "@/lib/dynamic-font";

import { api } from "@/convex/_generated/api";
import {
  GUEST_NAME,
  PASSWORD_MIN_LENGTH,
  isReservedUsername,
  isValidUsernameFormat,
} from "@/convex/constants";
import { scheduleOnRN } from "react-native-worklets";

import { authClient } from "@/lib/auth-client";
import { holdClaimPassword, releaseClaimPassword } from "@/lib/claim-password";
import { maskUsername } from "@/lib/masks";
import BrandIcon from "@/components/ui/brand-icon";
import { ProminentButton } from "@/components/ui/capsule-button";
import { OtpVerification } from "@/components/auth/otp-verification";
import { CapsuleTextField } from "@/components/ui/capsule-text-field";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { GuestOptions } from "@/components/auth/guest-options";
import { HelperText } from "@/components/ui/helper-text";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { PasswordField, type PasswordFieldRef } from "@/components/auth/password-field";
import { AuthModeToggle } from "@/components/auth/auth-mode-toggle";
import { firstError, firstErrorField, signUpSchema } from "@/lib/schemas";
import { ErrorText } from "@/components/ui/status-text";
import { announce } from "@/lib/a11y";
import { logSignUp } from "@/lib/events";
import { UNEXPECTED_ERROR, fail, succeed } from "@/lib/form-result";
import { recordOtpRequest } from "@/lib/otp-requests";
import { Colors } from "@/constants/theme";
import { useAppleAuth } from "@/hooks/use-apple-auth";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { useGuestSignIn } from "@/hooks/use-guest-sign-in";
import { AppleButton } from "@/components/auth/apple-button";
import { LabeledField } from "@/components/ui/labeled-field";

type SignUpState = { error?: string };
const initialState: SignUpState = {};

type SignUpAction = "sign-up" | "apple" | "guest";

const USERNAME_TAKEN = "USERNAME_IS_ALREADY_TAKEN";
const CLEAR_REASONS = ["PASSWORD_COMPROMISED", "APP_ATTEST_REQUIRED"];

type SignUpInput = { name: string; username: string; email: string; password: string };
type SignUpResult = SignUpState & { verify?: boolean; usernameTaken?: boolean };

async function createAccount(
  input: SignUpInput,
  emailFeatures: boolean,
  wasGuest: boolean,
): Promise<SignUpResult> {
  try {
    const response = await authClient.signUp.email({
      email: input.email,
      password: input.password,
      name: input.name,
      ...(input.username ? { username: input.username } : {}),
    });

    if (response.error) {
      if (response.error.code === USERNAME_TAKEN) {
        return {
          ...fail(
            emailFeatures
              ? "That username is taken. If the account is yours, sign in with your email and we'll send a new code."
              : "That username is taken. Please choose another.",
          ),
          usernameTaken: true,
        };
      }
      if (CLEAR_REASONS.includes(response.error.code ?? "") && response.error.message) {
        return fail(response.error.message);
      }
      if (response.error.status >= 500) return fail(UNEXPECTED_ERROR);
      return fail("Unable to create account. Please try a different email or username.");
    }
    logSignUp("email", wasGuest);

    if (emailFeatures) {
      holdClaimPassword(input.email, input.password);
      recordOtpRequest(input.email, "email-verification");
      succeed("Account created. Check your email for the verification code.");
      return { verify: true };
    }
    succeed("Account created. You're signed in.");
    return {};
  } catch {
    return fail(UNEXPECTED_ERROR);
  }
}

async function checkUsernameAvailable(username: string): Promise<boolean | null> {
  try {
    const result = await authClient.isUsernameAvailable({ username });
    return result.data ? result.data.available : null;
  } catch {
    return null;
  }
}

type UsernameLookup = { username: string } & (
  | { status: "checking" }
  | { status: "checked"; available: boolean | null }
);

function checkableUsername(username: string): "invalid" | "reserved" | "check" {
  const candidate = username.trim();
  if (!candidate || !isValidUsernameFormat(candidate)) return "invalid";
  if (isReservedUsername(candidate)) return "reserved";
  return "check";
}

type UsernameStatus = {
  text: string;
  color: ColorValue;
  icon: "ellipsis.circle" | "checkmark.circle.fill" | "exclamationmark.circle.fill";
};

function UsernameStatusRow({ status }: { status: UsernameStatus | null }) {
  const dfont = useDynamicFont();
  if (!status) return <HelperText>A unique handle you can also sign in with.</HelperText>;
  return (
    <HStack spacing={6} alignment="center">
      <Image
        systemName={status.icon}
        color={status.color}
        modifiers={[dfont({ size: 13 }), accessibilityHidden(true)]}
      />
      <Text modifiers={[dfont({ size: 13 }), foregroundStyle(status.color)]}>{status.text}</Text>
    </HStack>
  );
}

export default function SignUpScreen() {
  const dfont = useDynamicFont();
  const nameFieldState = useNativeState("");
  const [name, setName] = useState("");
  const [prefilledName, setPrefilledName] = useState("");
  const usernameState = useNativeState("");
  const [username, setUsername] = useState("");
  const emailFieldState = useNativeState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showVerification, setShowVerification] = useState(false);
  const [lastAction, setLastAction] = useState<SignUpAction | null>(null);
  const usernameRef = useRef<TextFieldRef>(null);
  const emailRef = useRef<TextFieldRef>(null);
  const passwordRef = useRef<PasswordFieldRef>(null);
  const apple = useAppleAuth({ successMessage: "Signed up with Apple" });
  const providers = useQuery(api.auth.getEnabledProviders);
  const showApple = apple.available && providers?.apple === true;
  const emailFeatures = providers?.emailFeatures === true;
  const { isGuest, hasAccount, name: sessionName } = useAuthStatus();
  const guest = useGuestSignIn();
  const showGuest = providers?.guest === true && !isGuest;
  const subtitle = isGuest
    ? "Your guest data comes with you, and you get it back on your next device."
    : emailFeatures
      ? "A verification code will be sent to confirm your email."
      : "Sign up and you're in. No email to confirm.";

  const activeField = useNativeState<string | null>(null);

  const [lookup, setLookup] = useState<UsernameLookup | null>(null);
  const usernameCheck = checkableUsername(username);
  const currentLookup = lookup?.username === username ? lookup : null;
  const usernameAvailable =
    usernameCheck === "invalid"
      ? null
      : usernameCheck === "reserved"
        ? false
        : currentLookup?.status === "checked"
          ? currentLookup.available
          : null;
  const isCheckingUsername = currentLookup?.status === "checking";

  useEffect(() => {
    const candidate = username.trim();
    if (checkableUsername(username) !== "check") return;
    let cancelled = false;
    const id = setTimeout(async () => {
      setLookup({ username, status: "checking" });
      const available = await checkUsernameAvailable(candidate);
      if (cancelled) return;
      setLookup({ username, status: "checked", available });
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [username]);

  useEffect(() => {
    if (usernameAvailable === true) announce("Username is available");
    else if (usernameAvailable === false) announce("This username is not available");
  }, [usernameAvailable]);

  if (isGuest && sessionName && sessionName !== GUEST_NAME && prefilledName !== sessionName) {
    setPrefilledName(sessionName);
    setName(sessionName);
  }

  useEffect(() => {
    if (prefilledName) nameFieldState.set(prefilledName);
  }, [prefilledName, nameFieldState]);

  const hasInput =
    name !== prefilledName || username.length > 0 || email.length > 0 || password.length > 0;
  const { pendingNavAction, discard, dismiss, dismissals } = useUnsavedChanges(hasInput && !showVerification);

  const [state, signUp, isPending] = useActionState<SignUpState, void>(async () => {
    const parsed = signUpSchema.safeParse({ name, username, email, password });
    if (!parsed.success) {
      const field = firstErrorField(parsed);
      if (field) activeField.set(`field-${field}`);
      return fail(firstError(parsed)!);
    }

    const result = await createAccount(parsed.data, emailFeatures, isGuest);
    if (result.usernameTaken) activeField.set("field-username");
    if (result.verify) setShowVerification(true);
    return result.error ? { error: result.error } : {};
  }, initialState);

  const start = (action: SignUpAction, run: () => void) => {
    setLastAction(action);
    startTransition(run);
  };

  const isLoading = [isPending, apple.isPending, guest.isPending, hasAccount].some(Boolean);
  const errors: Record<SignUpAction, string | undefined> = {
    "sign-up": state.error,
    apple: apple.error,
    guest: guest.error,
  };
  const error = lastAction ? errors[lastAction] : undefined;
  const usernameStatus: UsernameStatus | null = (() => {
    if (!username || !isValidUsernameFormat(username.trim().toLowerCase())) return null;
    if (isCheckingUsername) {
      return {
        text: "Checking availability...",
        color: Colors.mutedForeground,
        icon: "ellipsis.circle",
      };
    }
    if (usernameAvailable === true) {
      return {
        text: "Username is available",
        color: Colors.success,
        icon: "checkmark.circle.fill",
      };
    }
    if (usernameAvailable === false) {
      return {
        text: "This username is not available",
        color: Colors.destructive,
        icon: "exclamationmark.circle.fill",
      };
    }
    return null;
  })();

  if (showVerification) {
    return (
      <OtpVerification
        email={email}
        onBack={() => {
          setShowVerification(false);
          releaseClaimPassword();
          setPassword("");
        }}
      />
    );
  }

  return (
    <Host
      alignment="center"
      seedColor={Colors.primary}
      style={{ flex: 1, backgroundColor: Colors.background }}
    >
      <ScrollView
        modifiers={[
          scrollDismissesKeyboard("interactively"),
          scrollPosition(activeField, { anchor: "top" }),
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
              Create your account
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

          <AuthModeToggle key={dismissals} current="sign-up" />

          {error && <ErrorText>{error}</ErrorText>}

          <LabeledField label="Name" modifiers={[id("field-name")]}>
            <CapsuleTextField
              text={nameFieldState}
              placeholder="Your name"
              onTextChange={setName}
              onSubmit={() => usernameRef.current?.focus()}
              modifiers={[
                textInputAutocapitalization("words"),
                textContentType("name"),
                disabled(isLoading),
                submitLabel("next"),
                accessibilityLabel("Full name"),
                accessibilityHint("Enter the display name for your account"),
              ]}
            />
          </LabeledField>

          <LabeledField label="Username (optional)" modifiers={[id("field-username")]}>
            <CapsuleTextField
              ref={usernameRef}
              text={usernameState}
              placeholder="johndoe"
              onTextChange={(text) => {
                "worklet";
                const next = maskUsername(text);
                usernameState.set(next);
                scheduleOnRN(setUsername, next);
              }}
              onSubmit={() => emailRef.current?.focus()}
              modifiers={[
                keyboardType("ascii-capable"),
                autocorrectionDisabled(),
                textInputAutocapitalization("never"),
                textContentType("username"),
                disabled(isLoading),
                submitLabel("next"),
                accessibilityLabel("Username"),
                accessibilityHint("Choose a unique handle, 3 to 30 characters"),
              ]}
            />
            <UsernameStatusRow status={usernameStatus} />
          </LabeledField>

          <LabeledField label="Email" modifiers={[id("field-email")]}>
            <CapsuleTextField
              ref={emailRef}
              text={emailFieldState}
              placeholder="you@example.com"
              onTextChange={setEmail}
              onSubmit={() => passwordRef.current?.focus()}
              modifiers={[
                keyboardType("email-address"),
                autocorrectionDisabled(),
                textInputAutocapitalization("never"),
                textContentType("emailAddress"),
                disabled(isLoading),
                submitLabel("next"),
                accessibilityLabel("Email address"),
                accessibilityHint("Enter the email address you want to use for your account"),
              ]}
            />
          </LabeledField>

          <LabeledField label="Password" modifiers={[id("field-password")]}>
            <PasswordField
              ref={passwordRef}
              onTextChange={setPassword}
              onSubmit={() => start("sign-up", signUp)}
              contentType="newPassword"
              disabled={isLoading}
              accessibilityLabel="Password"
              accessibilityHint={`Choose a password with at least ${PASSWORD_MIN_LENGTH} characters`}
            />
            <HelperText>{`At least ${PASSWORD_MIN_LENGTH} characters.`}</HelperText>
          </LabeledField>

          <ProminentButton
            label={isPending ? "Creating account..." : "Create account"}
            onPress={() => start("sign-up", signUp)}
            disabled={isLoading}
          />

          {showApple && (
            <AppleButton
              type={AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP}
              onPress={() => start("apple", apple.signIn)}
              disabled={isLoading}
            />
          )}

          <GuestOptions
            screen="sign-up"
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

      <DiscardChangesDialog
        message="You have unsaved input that will be lost."
        pendingNavAction={pendingNavAction}
        onDiscard={discard}
        onDismiss={dismiss}
      />
    </Host>
  );
}
