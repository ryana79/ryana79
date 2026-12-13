"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { forgotPasswordSchema, resetPasswordSchema, signInSchema, signUpSchema } from "@/lib/validation/public";
import { requestPasswordReset, signIn, signUp } from "@/lib/actions/auth";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { isEmailOtpType, parseRecoveryParams } from "@/lib/auth-recovery";
import { Field } from "./field";
import { Btn, ButtonLink } from "@/components/site/btn";

type SignIn = z.infer<typeof signInSchema>;
type ForgotPassword = z.infer<typeof forgotPasswordSchema>;
type ResetPassword = z.infer<typeof resetPasswordSchema>;

export function LoginForm({
  next,
  initialMode = "login",
  resetSuccess = false,
  authError,
}: {
  next?: string;
  initialMode?: "login" | "forgot";
  resetSuccess?: boolean;
  authError?: string;
}) {
  const [mode, setMode] = useState<"login" | "forgot">(initialMode);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(
    authError ? "That sign-in link is invalid or has expired. Please try again." : null,
  );
  const [forgotSent, setForgotSent] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<SignIn>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "", next },
  });

  const forgotForm = useForm<ForgotPassword>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const openForgot = () => {
    const typedEmail = getValues("email")?.trim();
    if (typedEmail) forgotForm.setValue("email", typedEmail);
    setError(null);
    setForgotSent(false);
    setMode("forgot");
  };

  const openLogin = () => {
    setError(null);
    setForgotSent(false);
    setMode("login");
  };

  const onSubmit = (v: SignIn) =>
    start(async () => {
      setError(null);
      const res = await signIn(v); // redirects on success
      if (res && !res.ok) setError(res.error);
    });

  const onForgotSubmit = (v: ForgotPassword) =>
    start(async () => {
      setError(null);
      const res = await requestPasswordReset(v);
      if (!res.ok) {
        if (res.fieldErrors?.email?.[0]) forgotForm.setError("email", { message: res.fieldErrors.email[0] });
        else setError(res.error);
        return;
      }
      setForgotSent(true);
    });

  if (mode === "forgot") {
    if (forgotSent) {
      return (
        <div className="space-y-4">
          <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-emerald-100">
            <p className="font-semibold">Check your email.</p>
            <p className="mt-1 text-sm">
              If an account exists for that email address, we sent a password reset link. Check your inbox and spam folder.
            </p>
          </div>
          <Btn type="button" variant="outline" onClick={openLogin} className="w-full">
            Back to log in
          </Btn>
        </div>
      );
    }

    return (
      <form onSubmit={forgotForm.handleSubmit(onForgotSubmit)} noValidate className="space-y-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-white">Reset your password</p>
          <p className="text-sm text-white/60">
            Enter the email address for your account and we&apos;ll send a link to reset your password.
          </p>
        </div>
        <Field label="Email" htmlFor="forgot-email" error={forgotForm.formState.errors.email?.message}>
          <input id="forgot-email" type="email" autoComplete="email" className="field" {...forgotForm.register("email")} />
        </Field>
        {error ? <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
        <Btn type="submit" disabled={pending} className="w-full">
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}Send reset link
        </Btn>
        <p className="text-center text-sm text-white/55">
          Remembered your password?{" "}
          <button type="button" onClick={openLogin} className="text-brand underline underline-offset-4">
            Back to log in
          </button>
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {resetSuccess ? (
        <div role="status" className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-100">
          Your password has been updated. Log in with your new password.
        </div>
      ) : null}
      <Field label="Email" htmlFor="login-email" error={errors.email?.message}>
        <input id="login-email" type="email" autoComplete="email" className="field" {...register("email")} />
      </Field>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="login-password" className="block text-sm font-medium text-white/85">
            Password
          </label>
          <button
            type="button"
            onClick={openForgot}
            className="text-xs font-medium text-brand underline-offset-4 hover:underline"
          >
            Forgot password?
          </button>
        </div>
        <input id="login-password" type="password" autoComplete="current-password" className="field" {...register("password")} />
        {errors.password?.message ? <p role="alert" className="text-xs text-red-300">{errors.password.message}</p> : null}
      </div>
      {error ? <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
      <Btn type="submit" disabled={pending} className="w-full">{pending ? <Loader2 className="size-4 animate-spin" /> : null}Log in</Btn>
      <p className="text-center text-sm text-white/55">No account? <Link href="/register" className="text-brand underline underline-offset-4">Create a parent or adult account</Link></p>
    </form>
  );
}

async function resolveRecoverySession(): Promise<"ready" | "invalid"> {
  try {
    const params = parseRecoveryParams(window.location.search, window.location.hash);

    if (params.error || params.errorDescription) {
      return "invalid";
    }

    // Scrub implicit hash tokens before creating the PKCE-mode browser client so
    // detectSessionInUrl does not reject the implicit recovery fragment.
    if (params.accessToken && params.refreshToken) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      const supabase = createBrowserSupabase();
      const { data, error } = await supabase.auth.setSession({
        access_token: params.accessToken,
        refresh_token: params.refreshToken,
      });
      return !error && data.session ? "ready" : "invalid";
    }

    const supabase = createBrowserSupabase();

    if (params.tokenHash) {
      const otpType = isEmailOtpType(params.type) ? params.type : "recovery";
      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: params.tokenHash,
        type: otpType,
      });
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("token_hash");
      cleanUrl.searchParams.delete("type");
      window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`);
      return !error && data.session ? "ready" : "invalid";
    }

    if (params.code) {
      const { data: initial } = await supabase.auth.getSession();
      if (initial.session) {
        const cleanUrl = new URL(window.location.href);
        if (cleanUrl.searchParams.has("code") || cleanUrl.searchParams.has("sb_flow_id")) {
          cleanUrl.searchParams.delete("code");
          cleanUrl.searchParams.delete("sb_flow_id");
          window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`);
        }
        return "ready";
      }

      const currentCode = new URLSearchParams(window.location.search).get("code");
      if (currentCode === params.code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(
          params.code,
          params.flowId ? { flowId: params.flowId } : undefined,
        );
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("code");
        cleanUrl.searchParams.delete("sb_flow_id");
        window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`);
        return !error && data.session ? "ready" : "invalid";
      }

      return "invalid";
    }

    const { data, error } = await supabase.auth.getUser();
    return !error && data.user ? "ready" : "invalid";
  } catch {
    return "invalid";
  }
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "ready" | "invalid">("checking");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const initPromiseRef = useRef<Promise<"ready" | "invalid"> | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPassword>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirm_password: "" },
  });

  useEffect(() => {
    let cancelled = false;
    if (!initPromiseRef.current) {
      initPromiseRef.current = resolveRecoverySession();
    }
    initPromiseRef.current.then((nextStatus) => {
      if (!cancelled) setStatus(nextStatus);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmit = (values: ResetPassword) =>
    start(async () => {
      setError(null);
      try {
        const supabase = createBrowserSupabase();
        const { error: updateError } = await supabase.auth.updateUser({ password: values.password });
        if (updateError) {
          setError(
            updateError.message.toLowerCase().includes("different from the old password")
              ? "Choose a new password that is different from your previous password."
              : "We couldn't update your password. Request a new reset link and try again.",
          );
          return;
        }
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
        router.replace("/login?reset=success");
        router.refresh();
      } catch {
        setError("We couldn't update your password. Request a new reset link and try again.");
      }
    });

  if (status === "checking") {
    return (
      <div role="status" className="flex items-center justify-center gap-2 py-8 text-sm text-white/65">
        <Loader2 className="size-4 animate-spin text-brand" />
        <span>Verifying your reset link...</span>
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div className="space-y-4">
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-red-100">
          <p className="font-semibold">This reset link is invalid or has expired.</p>
          <p className="mt-1 text-sm text-red-200/85">
            Password reset links can only be used once and expire after a short time. Request a fresh link to continue.
          </p>
        </div>
        <ButtonLink href="/login?forgot=1" className="w-full">
          Request a new reset link
        </ButtonLink>
        <p className="text-center text-sm text-white/55">
          <Link href="/login" className="text-brand underline underline-offset-4">
            Back to log in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field
        label="New password"
        htmlFor="reset-password"
        error={errors.password?.message}
        hint="At least 10 characters."
        required
      >
        <input id="reset-password" type="password" autoComplete="new-password" className="field" {...register("password")} />
      </Field>
      <Field
        label="Confirm new password"
        htmlFor="reset-confirm-password"
        error={errors.confirm_password?.message}
        required
      >
        <input
          id="reset-confirm-password"
          type="password"
          autoComplete="new-password"
          className="field"
          {...register("confirm_password")}
        />
      </Field>
      {error ? <p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
      <Btn type="submit" disabled={pending} className="w-full">
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}Update password
      </Btn>
      <p className="text-center text-sm text-white/55">
        <Link href="/login" className="text-brand underline underline-offset-4">
          Back to log in
        </Link>
      </p>
    </form>
  );
}

type SignUp = z.input<typeof signUpSchema>;

export function RegisterForm() {
  const [pending, start] = useTransition();
  const [needsConfirmation, setNeedsConfirmation] = useState<boolean | null>(null);
  const { register, handleSubmit, setError, formState: { errors } } = useForm<SignUp>({ resolver: zodResolver(signUpSchema) });
  const onSubmit = (v: SignUp) =>
    start(async () => {
      const res = await signUp(v);
      if (!res.ok) {
        Object.entries(res.fieldErrors ?? {}).forEach(([k, m]) => setError(k as keyof SignUp, { message: m[0] }));
        toast.error(res.error);
        return;
      }
      setNeedsConfirmation(res.data.needsConfirmation);
    });
  if (needsConfirmation !== null) {
    return (
      <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-emerald-100">
        <p className="font-semibold">Account created.</p>
        <p className="mt-1 text-sm">{needsConfirmation ? "Check your email to confirm your address, then log in." : "You can log in now."}</p>
        <Link href="/login" className="mt-3 inline-block text-sm text-white underline underline-offset-4">Go to log in</Link>
      </div>
    );
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="Your name" htmlFor="reg-name" error={errors.display_name?.message} required><input id="reg-name" autoComplete="name" className="field" {...register("display_name")} /></Field>
      <Field label="Email" htmlFor="reg-email" error={errors.email?.message} required><input id="reg-email" type="email" autoComplete="email" className="field" {...register("email")} /></Field>
      <Field label="Password" htmlFor="reg-password" error={errors.password?.message} hint="At least 10 characters." required><input id="reg-password" type="password" autoComplete="new-password" className="field" {...register("password")} /></Field>
      <label className="flex items-start gap-3 text-sm text-white/70"><input type="checkbox" className="mt-1 size-4 accent-[#147dff]" {...register("is_adult")} /><span>I am a parent, guardian or an adult (18+). Accounts for children under 18 are created and controlled by a parent or guardian.</span></label>
      {errors.is_adult ? <p role="alert" className="text-xs text-red-300">{errors.is_adult.message}</p> : null}
      <label className="flex items-start gap-3 text-sm text-white/70"><input type="checkbox" className="mt-1 size-4 accent-[#147dff]" {...register("accept_terms")} /><span>I agree to the <Link href="/terms" className="text-brand underline underline-offset-4">Terms</Link> and <Link href="/privacy" className="text-brand underline underline-offset-4">Privacy Policy</Link>.</span></label>
      {errors.accept_terms ? <p role="alert" className="text-xs text-red-300">{errors.accept_terms.message}</p> : null}
      <Btn type="submit" disabled={pending} className="w-full">{pending ? <Loader2 className="size-4 animate-spin" /> : null}Create account</Btn>
      <p className="text-center text-sm text-white/55">Already registered? <Link href="/login" className="text-brand underline underline-offset-4">Log in</Link></p>
    </form>
  );
}
