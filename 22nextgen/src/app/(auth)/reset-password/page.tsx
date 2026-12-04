import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-extrabold uppercase">Reset password</h1>
      <p className="mb-6 mt-1 text-sm text-white/55">Choose a new password for your 22 NEXT GEN account.</p>
      <ResetPasswordForm />
    </>
  );
}
