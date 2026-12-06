"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { signup, type FormState } from "../actions";

export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signup, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage>{state.error}</FormMessage>
      <Field label="Full name" name="fullName" autoComplete="name" required defaultValue={v.fullName} error={e.fullName} />
      <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={v.email} error={e.email} />
      <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" placeholder="+234 801 234 5678"
        defaultValue={v.phone} error={e.phone} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required
        hint="At least 8 characters, with a letter and a number" error={e.password} />
      <Button type="submit" pending={pending}>Create account</Button>
      <p className="text-center text-xs text-ink-500">
        By creating an account you agree to our terms and privacy policy.
      </p>
    </form>
  );
}
