"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { resendCode, verifyEmail, type FormState } from "../actions";

export function VerifyForm() {
  const email = useSearchParams().get("email") ?? "";
  const [state, action, pending] = useActionState<FormState, FormData>(verifyEmail, {});
  const [resendState, resendAction, resending] = useActionState<FormState, FormData>(resendCode, {});

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-600 dark:text-ink-300">
        We sent a 6-digit code to <strong className="text-ink-900 dark:text-white">{email || "your email"}</strong>.
        Enter it below, or tap the link in the email.
      </p>
      <form action={action} className="flex flex-col gap-5" noValidate>
        <FormMessage>{state.error}</FormMessage>
        <input type="hidden" name="email" value={email} />
        <Field label="Verification code" name="token" inputMode="numeric" autoComplete="one-time-code"
          maxLength={6} pattern="\d{6}" required autoFocus className="[&_input]:text-center [&_input]:text-2xl [&_input]:tracking-[0.5em]"
          error={state.fieldErrors?.token ?? state.fieldErrors?.email} />
        <Button type="submit" pending={pending}>Verify email</Button>
      </form>
      <form action={resendAction} className="flex flex-col items-center gap-3">
        <input type="hidden" name="email" value={email} />
        <FormMessage tone={resendState.error ? "error" : "success"}>{resendState.error ?? resendState.success}</FormMessage>
        <Button type="submit" variant="ghost" pending={resending}>Resend code</Button>
      </form>
    </div>
  );
}
