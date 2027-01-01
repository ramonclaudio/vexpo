import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { ColorValue } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import { useQuery } from "convex/react";
import { useNativeState, type TextInputRef } from "@expo/ui";
import { id } from "@expo/ui/swift-ui/modifiers";

import { api } from "@/convex/_generated/api";
import {
  GUEST_NAME,
  PASSWORD_MIN_LENGTH,
  isReservedUsername,
  isValidUsernameFormat,
} from "@/convex/constants";

import { authClient } from "@/lib/auth-client";
import { holdClaimPassword, releaseClaimPassword } from "@/lib/claim-password";
import BrandIcon from "@/components/ui/brand-icon";
import { ProminentButton } from "@/components/ui/capsule-button";
import { OtpVerification } from "@/components/auth/otp-verification";
import { CapsuleTextField } from "@/components/ui/capsule-text-field";
import { DiscardChangesDialog } from "@/components/ui/discard-changes-dialog";
import { GuestOptions } from "@/components/auth/guest-options";
import { HelperText } from "@/components/ui/helper-text";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { PasswordField, withoutStrongPassword } from "@/components/auth/password-field";
import { AuthModeToggle } from "@/components/auth/auth-mode-toggle";
import { parseSignUp, type SignUpInput } from "@/lib/validation";
import { ErrorText, IconText } from "@/components/ui/status-text";
import { announce } from "@/lib/a11y";
import { logSignUp } from "@/lib/events";
import { UNEXPECTED_ERROR, fail, succeed, type FormState } from "@/lib/form-result";
import { recordOtpRequest } from "@/lib/otp-requests";
import { useColors } from "@/hooks/use-theme";
import { useAppleAuth } from "@/hooks/use-apple-auth";
import { useAuthStatus } from "@/hooks/use-auth-status";
import { useGuestSignIn } from "@/hooks/use-guest-sign-in";
import { AppleButton } from "@/components/auth/apple-button";
import { LabeledField } from "@/components/ui/labeled-field";
import { Page, PageTitle } from "@/components/ui/page";
import { useScrollTarget } from "@/components/ui/scroll-area";
import { EmailField, UsernameField } from "@/components/auth/fields";

const initialState: FormState = {};

type SignUpAction = "sign-up" | "apple" | "guest";

const USERNAME_TAKEN = "USERNAME_IS_ALREADY_TAKEN";
const PASSWORD_LEAKED = "PASSWORD_COMPROMISED";

type SignUpResult = FormState & { verify?: boolean; usernameTaken?: boolean };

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
      if (response.error.code === PASSWORD_LEAKED && response.error.message) {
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
  { status: "checking" } | { status: "checked"; available: boolean | null }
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
  if (!status) return <HelperText>You can sign in with this too.</HelperText>;
  return (
    <IconText icon={status.icon} color={status.color} size={13}>
      {status.text}
    </IconText>
  );
}

export default function SignUpScreen() {
  const colors = useColors();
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
  const usernameRef = useRef<TextInputRef>(null);
  const emailRef = useRef<TextInputRef>(null);
  const passwordRef = useRef<TextInputRef>(null);
  const apple = useAppleAuth({ successMessage: "Signed up with Apple" });
  const providers = useQuery(api.auth.getEnabledProviders);
  const showApple = apple.available && providers?.apple === true;
  const emailFeatures = providers?.emailFeatures === true;
  const { isGuest, hasAccount, name: sessionName } = useAuthStatus();
  const guest = useGuestSignIn();
  const showGuest = providers?.guest === true && !isGuest;
  const subtitle = isGuest
    ? "Everything you did as a guest comes with you, and you'll have it on your other devices too."
    : emailFeatures
      ? "A verification code will be sent to confirm your email."
      : "Sign up and you're in. No email to confirm.";

  const activeField = useScrollTarget();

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
  const { pendingNavAction, discard, dismiss, dismissals } = useUnsavedChanges(
    hasInput && !showVerification,
  );

  const [state, signUp, isPending] = useActionState<FormState, void>(async () => {
    const parsed = parseSignUp({ name, username, email, password });
    if (!parsed.success) {
      activeField.set(`field-${parsed.field}`);
      return fail(parsed.error);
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
        color: colors.mutedForeground,
        icon: "ellipsis.circle",
      };
    }
    if (usernameAvailable === true) {
      return {
        text: "Username is available",
        color: colors.success,
        icon: "checkmark.circle.fill",
      };
    }
    if (usernameAvailable === false) {
      return {
        text: "This username is not available",
        color: colors.destructive,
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
    <Page
      scrollTo={[activeField, { anchor: "top" }]}
      footer={
        <DiscardChangesDialog
          message="You have unsaved input that will be lost."
          pendingNavAction={pendingNavAction}
          onDiscard={discard}
          onDismiss={dismiss}
        />
      }
    >
      <BrandIcon />
      <PageTitle subtitle={subtitle} reserveLines>
        Create your account
      </PageTitle>

      <AuthModeToggle key={dismissals} current="sign-up" />

      <LabeledField label="Name" modifiers={[id("field-name")]}>
        <CapsuleTextField
          value={nameFieldState}
          placeholder="Your name"
          onChangeText={setName}
          onSubmitEditing={() => usernameRef.current?.focus()}
          autoCapitalize="words"
          autoComplete="name"
          editable={!isLoading}
          returnKeyType="next"
          accessibilityLabel="Full name"
          hint="Enter the display name for your account"
        />
      </LabeledField>

      <LabeledField label="Username (optional)" modifiers={[id("field-username")]}>
        <UsernameField
          ref={usernameRef}
          value={usernameState}
          onChange={setUsername}
          onSubmitEditing={() => emailRef.current?.focus()}
          hint="Choose a unique handle, 3 to 30 characters"
          disabled={isLoading}
        />
        <UsernameStatusRow status={usernameStatus} />
      </LabeledField>

      <LabeledField label="Email" modifiers={[id("field-email")]}>
        <EmailField
          ref={emailRef}
          value={emailFieldState}
          onChangeText={setEmail}
          onSubmitEditing={() => passwordRef.current?.focus()}
          autoComplete="email"
          hint="Enter the email address you want to use for your account"
          disabled={isLoading}
        />
      </LabeledField>

      <LabeledField label="Password" modifiers={[id("field-password")]}>
        <PasswordField
          ref={passwordRef}
          onChangeText={setPassword}
          onSubmitEditing={() => start("sign-up", signUp)}
          autoComplete={withoutStrongPassword("new-password")}
          disabled={isLoading}
          accessibilityLabel="Password"
          hint={`Choose a password with at least ${PASSWORD_MIN_LENGTH} characters`}
        />
        <HelperText>{`At least ${PASSWORD_MIN_LENGTH} characters.`}</HelperText>
      </LabeledField>

      {error && <ErrorText>{error}</ErrorText>}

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
    </Page>
  );
}
