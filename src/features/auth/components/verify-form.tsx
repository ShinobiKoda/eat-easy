"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { resendCode, verifyEmail, type FormState } from "../actions";
import { verifySchema } from "../schemas";
import { useValidatedAction } from "../use-validated-action";

export function VerifyForm() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const sendFailed = params.get("error") === "send";
  const { pending, formProps, fieldErrors, error } = useValidatedAction(verifySchema, verifyEmail);
  const [resendState, resendAction, resending] = useActionState<FormState, FormData>(resendCode, {});

  return (
    <div className="flex flex-col gap-6">
      <p className="text-ink-600 dark:text-ink-300">
        We sent a 6-digit code to <strong className="text-ink-900 dark:text-white">{email || "your email"}</strong>.
        Enter it below, or tap the link in the email.
      </p>
      <form {...formProps} className="flex flex-col gap-5">
        <FormMessage>{error ?? (sendFailed ? "We couldn't send your code. Tap \"Resend code\" below to try again." : undefined)}</FormMessage>
        <input type="hidden" name="email" value={email} />
        <Field label="Verification code" name="token" inputMode="numeric" autoComplete="one-time-code"
          pattern="\d{6}" required autoFocus placeholder="000000"
          // Digits only, capped at 6, so a pasted "123 456" still works.
          onInput={(ev) => { ev.currentTarget.value = ev.currentTarget.value.replace(/\D/g, "").slice(0, 6); }} className="[&_input]:text-center [&_input]:text-2xl [&_input]:tracking-[0.5em]"
          error={fieldErrors.token ?? fieldErrors.email} />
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
