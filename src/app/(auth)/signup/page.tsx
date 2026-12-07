import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { Divider, GoogleButton } from "@/features/auth/components/google-button";
import { SignupForm } from "@/features/auth/components/signup-form";

export const metadata: Metadata = {
  title: "Create account",
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return (
    <>
      <AuthHeader
        title="Create your account"
        subtitle={<>Already have one? <Link href="/login" className="font-semibold text-accent hover:underline">Log in</Link></>}
      />
      <GoogleButton />
      <Divider />
      <SignupForm />
    </>
  );
}
