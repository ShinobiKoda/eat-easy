import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeader
        title="Forgot your password?"
        subtitle={<>Remembered it? <Link href="/login" className="font-semibold text-plum-500 hover:underline">Log in</Link></>}
      />
      <ForgotPasswordForm />
    </>
  );
}
