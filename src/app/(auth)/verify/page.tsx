import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { VerifyForm } from "@/features/auth/components/verify-form";

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false, follow: false },
};

export default function VerifyPage() {
  return (
    <>
      <AuthHeader title="Check your inbox" />
      <Suspense>
        <VerifyForm />
      </Suspense>
    </>
  );
}
