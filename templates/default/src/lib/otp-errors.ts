export type OtpErrorInfo = { message: string; badCode: boolean; requestNew: boolean };

const INVALID: OtpErrorInfo = {
  message: "That code isn't right. Check it and try again.",
  badCode: true,
  requestNew: false,
};
const EXPIRED: OtpErrorInfo = {
  message: "This code has expired. Request a new one.",
  badCode: false,
  requestNew: true,
};
const TOO_MANY_ATTEMPTS: OtpErrorInfo = {
  message: "Too many wrong codes. Request a new one.",
  badCode: false,
  requestNew: true,
};
const RATE_LIMITED: OtpErrorInfo = {
  message: "Too many tries. Wait a minute and try again.",
  badCode: false,
  requestNew: false,
};

const BY_CODE: Record<string, OtpErrorInfo> = {
  INVALID_OTP: INVALID,
  OTP_EXPIRED: EXPIRED,
  TOO_MANY_ATTEMPTS,
};

export function otpErrorInfo(error: { code?: string; status?: number }): OtpErrorInfo | undefined {
  if (error.status === 429) return RATE_LIMITED;
  return error.code ? BY_CODE[error.code] : undefined;
}
