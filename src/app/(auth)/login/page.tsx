import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <>
      <AuthHeader
        title="Welcome back"
        subtitle={<>New here? <Link href="/signup" className="font-semibold text-accent hover:underline">Create an account</Link></>}
      />
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
