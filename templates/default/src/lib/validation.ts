import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_FORMAT_REGEX,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  isReservedUsername,
} from "@/convex/constants";

type Rule = [passes: (value: string) => boolean, error: string];

type Field = {
  clean?: (value: string) => string;
  optional?: boolean;
  rules: Rule[];
};

export type Parsed<K extends string> =
  { success: true; data: Record<K, string> } | { success: false; field: K; error: string };

const EMAIL_FORMAT_REGEX =
  /^(?:[a-z0-9_'+-]+\.)*[a-z0-9_'+-]*[a-z0-9_+-]@(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/;

const lowercase = (value: string) => value.trim().toLowerCase();
const required = (error: string): Rule => [(value) => value.length > 0, error];

const usernameLongEnough: Rule = [
  (value) => value.length >= USERNAME_MIN_LENGTH,
  `Username must be at least ${USERNAME_MIN_LENGTH} characters`,
];

const username: Field = {
  clean: lowercase,
  rules: [
    usernameLongEnough,
    [
      (value) => value.length <= USERNAME_MAX_LENGTH,
      `Username must be ${USERNAME_MAX_LENGTH} characters or fewer`,
    ],
    [(value) => USERNAME_FORMAT_REGEX.test(value), "Letters, numbers, dots, and underscores only"],
    [(value) => !isReservedUsername(value), "That username is reserved"],
  ],
};

const optionalUsername: Field = { ...username, optional: true };

const password: Field = {
  rules: [
    [
      (value) => value.length >= PASSWORD_MIN_LENGTH,
      `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
    ],
    [
      (value) => value.length <= PASSWORD_MAX_LENGTH,
      `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer`,
    ],
  ],
};

const email: Field = {
  clean: lowercase,
  rules: [[(value) => EMAIL_FORMAT_REGEX.test(value), "Enter a valid email address"]],
};

const name: Field = { clean: (value) => value.trim(), rules: [required("Name is required")] };

const otp: Field = { rules: [[(value) => /^\d{6}$/.test(value), "Enter the 6‑digit code"]] };

const confirmPassword: Field = { rules: [] };

function form<K extends string>(fields: Record<K, Field>) {
  return (values: Record<K, string>): Parsed<K> => {
    const data = { ...values };
    for (const key in fields) {
      const { clean, optional, rules } = fields[key];
      const value = clean ? clean(values[key]) : values[key];
      const broken = optional && !value ? undefined : rules.find(([passes]) => !passes(value));
      if (broken) return { success: false, field: key, error: broken[1] };
      data[key] = value;
    }
    return { success: true, data };
  };
}

function passwordsMatch<K extends string>(
  parsed: Parsed<K | "password" | "confirmPassword">,
): Parsed<K | "password" | "confirmPassword"> {
  if (!parsed.success || parsed.data.password === parsed.data.confirmPassword) return parsed;
  return { success: false, field: "confirmPassword", error: "Passwords do not match" };
}

export const parseSignInEmail = form({
  email,
  password: { rules: [required("Password is required")] },
});

export const parseSignInUsername = form({
  username: { clean: lowercase, rules: [usernameLongEnough] },
  password: { rules: [required("Password is required")] },
});

export const parseSignUp = form({ name, username: optionalUsername, email, password });
export type SignUpInput = Record<"name" | "username" | "email" | "password", string>;

export const parseForgotPassword = form({ email });

const resetPassword = form({ email, otp, password, confirmPassword });
export const parseResetPassword = (values: Parameters<typeof resetPassword>[0]) =>
  passwordsMatch(resetPassword(values));

const changePassword = form({
  current: { rules: [required("Enter your current password")] },
  password,
  confirmPassword,
});
export const parseChangePassword = (values: Parameters<typeof changePassword>[0]) =>
  passwordsMatch(changePassword(values));

export const parseProfile = form({ name, username, email });
export const parseProfileOptionalUsername = form({ name, username: optionalUsername, email });
export const parseGuestProfile = form({ name });
