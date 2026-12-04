import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockCreateClient = vi.fn();
const mockIsSupabaseConfigured = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: (...args: unknown[]) => mockCreateClient(...args),
}));

vi.mock("@/lib/env", () => ({
  siteUrl: "https://22nextgen.com",
  isSupabaseConfigured: (...args: unknown[]) => mockIsSupabaseConfigured(...args),
}));

import {
  isEmailOtpType,
  parseRecoveryParams,
  passwordResetRedirectUrl,
  recoveryErrorRedirect,
  resolveCallbackNext,
} from "@/lib/auth-recovery";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation/public";
import { requestPasswordReset } from "@/lib/actions/auth";
import { GET as authCallbackGet } from "@/app/auth/callback/route";

describe("password reset validation schemas", () => {
  it("validates forgotPasswordSchema emails", () => {
    expect(forgotPasswordSchema.safeParse({ email: "coach@22nextgen.com" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "  coach@22nextgen.com  " }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
    expect(forgotPasswordSchema.safeParse({ email: "" }).success).toBe(false);
  });

  it("enforces password minimum length and confirmation match in resetPasswordSchema", () => {
    expect(
      resetPasswordSchema.safeParse({
        password: "strong-password-22",
        confirm_password: "strong-password-22",
      }).success,
    ).toBe(true);

    const shortRes = resetPasswordSchema.safeParse({
      password: "short",
      confirm_password: "short",
    });
    expect(shortRes.success).toBe(false);

    const mismatchRes = resetPasswordSchema.safeParse({
      password: "strong-password-22",
      confirm_password: "different-password-22",
    });
    expect(mismatchRes.success).toBe(false);
    if (!mismatchRes.success) {
      expect(mismatchRes.error.issues[0]?.path).toEqual(["confirm_password"]);
    }
  });
});

describe("auth recovery helpers", () => {
  it("builds passwordResetRedirectUrl defaulting to https://22nextgen.com/reset-password", () => {
    expect(passwordResetRedirectUrl("")).toBe("https://22nextgen.com/reset-password");
    expect(passwordResetRedirectUrl("https://22nextgen.com/")).toBe("https://22nextgen.com/reset-password");
    expect(passwordResetRedirectUrl("https://22nextgen.com")).toBe("https://22nextgen.com/reset-password");
  });

  it("parses implicit hash tokens, PKCE codes, token_hash OTP, and errors", () => {
    const hashParsed = parseRecoveryParams(
      "",
      "#access_token=tok_a&refresh_token=tok_r&token_type=bearer&type=recovery",
    );
    expect(hashParsed).toMatchObject({
      accessToken: "tok_a",
      refreshToken: "tok_r",
      type: "recovery",
      code: null,
      tokenHash: null,
      error: null,
    });

    const pkceParsed = parseRecoveryParams("?code=abc123&sb_flow_id=flow_999", "");
    expect(pkceParsed).toMatchObject({
      code: "abc123",
      flowId: "flow_999",
      accessToken: null,
      refreshToken: null,
    });

    const otpParsed = parseRecoveryParams("?token_hash=th_123&type=recovery", "");
    expect(otpParsed).toMatchObject({
      tokenHash: "th_123",
      type: "recovery",
    });

    const errorParsed = parseRecoveryParams("", "#error=access_denied&error_description=Link+expired");
    expect(errorParsed).toMatchObject({
      error: "access_denied",
      errorDescription: "Link expired",
    });
  });

  it("validates OTP types and safe callback redirects", () => {
    expect(isEmailOtpType("recovery")).toBe(true);
    expect(isEmailOtpType("magiclink")).toBe(true);
    expect(isEmailOtpType("invalid")).toBe(false);
    expect(isEmailOtpType(null)).toBe(false);

    expect(resolveCallbackNext(new URLSearchParams("type=recovery"))).toBe("/reset-password");
    expect(resolveCallbackNext(new URLSearchParams("next=/reset-password"))).toBe("/reset-password");
    expect(resolveCallbackNext(new URLSearchParams("type=recovery&next=https://evil.example"))).toBe("/reset-password");
    expect(resolveCallbackNext(new URLSearchParams("next=//evil.example"))).toBe("/dashboard");
    expect(recoveryErrorRedirect("/reset-password")).toBe("/reset-password?error=invalid_link");
    expect(recoveryErrorRedirect("/dashboard")).toBe("/login?error=auth_callback_failed");
  });
});

describe("requestPasswordReset server action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(true);
  });

  it("rejects invalid email without calling Supabase", async () => {
    const res = await requestPasswordReset({ email: "not-valid" });
    expect(res.ok).toBe(false);
    expect(mockCreateClient).not.toHaveBeenCalled();
  });

  it("calls resetPasswordForEmail with https://22nextgen.com/reset-password and does not reveal whether the email exists", async () => {
    const resetPasswordForEmail = vi.fn().mockResolvedValue({ data: {}, error: { message: "User not found" } });
    mockCreateClient.mockResolvedValue({ auth: { resetPasswordForEmail } });

    const res = await requestPasswordReset({ email: "anyone@example.com" });
    expect(res).toEqual({ ok: true });
    expect(resetPasswordForEmail).toHaveBeenCalledWith("anyone@example.com", {
      redirectTo: "https://22nextgen.com/reset-password",
    });
  });
});

describe("GET /auth/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(true);
  });

  it("exchanges PKCE code and redirects to /reset-password", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ data: { session: {} }, error: null });
    mockCreateClient.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const req = new NextRequest("https://22nextgen.com/auth/callback?code=pkce-123&next=/reset-password");
    const res = await authCallbackGet(req);

    expect(exchangeCodeForSession).toHaveBeenCalledWith("pkce-123", undefined);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://22nextgen.com/reset-password");
  });

  it("verifies token_hash recovery OTP and redirects to /reset-password", async () => {
    const verifyOtp = vi.fn().mockResolvedValue({ data: { session: {} }, error: null });
    mockCreateClient.mockResolvedValue({ auth: { verifyOtp } });

    const req = new NextRequest("https://22nextgen.com/auth/callback?token_hash=hash-456&type=recovery");
    const res = await authCallbackGet(req);

    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "hash-456", type: "recovery" });
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://22nextgen.com/reset-password");
  });

  it("blocks external open-redirect next targets", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ data: { session: {} }, error: null });
    mockCreateClient.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const req = new NextRequest("https://22nextgen.com/auth/callback?code=pkce-123&type=recovery&next=https://evil.com");
    const res = await authCallbackGet(req);

    expect(res.headers.get("location")).toBe("https://22nextgen.com/reset-password");
  });

  it("redirects to /reset-password?error=invalid_link when recovery exchange fails", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ data: { session: null }, error: { message: "Expired" } });
    mockCreateClient.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const req = new NextRequest("https://22nextgen.com/auth/callback?code=bad&next=/reset-password");
    const res = await authCallbackGet(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://22nextgen.com/reset-password?error=invalid_link");
  });
});
