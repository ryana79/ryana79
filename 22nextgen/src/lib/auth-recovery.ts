import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNext } from "@/lib/validation/public";

export const DEFAULT_AUTH_SITE_URL = "https://22nextgen.com";

const VALID_EMAIL_OTP_TYPES: ReadonlySet<EmailOtpType> = new Set([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export function passwordResetRedirectUrl(siteUrlOverride?: string): string {
  const raw = (siteUrlOverride ?? process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_AUTH_SITE_URL).trim();
  const base = (raw || DEFAULT_AUTH_SITE_URL).replace(/\/$/, "");
  return `${base}/reset-password`;
}

export function isEmailOtpType(value: string | null | undefined): value is EmailOtpType {
  return Boolean(value && VALID_EMAIL_OTP_TYPES.has(value as EmailOtpType));
}

export type RecoveryUrlParams = {
  accessToken: string | null;
  refreshToken: string | null;
  code: string | null;
  flowId: string | null;
  tokenHash: string | null;
  type: string | null;
  error: string | null;
  errorDescription: string | null;
};

export function parseRecoveryParams(search: string, hash: string): RecoveryUrlParams {
  const searchParams = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const hashParams = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  return {
    accessToken: hashParams.get("access_token"),
    refreshToken: hashParams.get("refresh_token"),
    code: searchParams.get("code"),
    flowId: searchParams.get("sb_flow_id"),
    tokenHash: searchParams.get("token_hash"),
    type: searchParams.get("type") ?? hashParams.get("type"),
    error: searchParams.get("error") ?? hashParams.get("error") ?? searchParams.get("error_code") ?? hashParams.get("error_code"),
    errorDescription: searchParams.get("error_description") ?? hashParams.get("error_description"),
  };
}

export function resolveCallbackNext(searchParams: URLSearchParams): string {
  const type = searchParams.get("type");
  const fallback = type === "recovery" ? "/reset-password" : "/dashboard";
  return safeNext(searchParams.get("next"), fallback);
}

export function recoveryErrorRedirect(targetPath: string): string {
  return targetPath === "/reset-password" ? "/reset-password?error=invalid_link" : "/login?error=auth_callback_failed";
}
