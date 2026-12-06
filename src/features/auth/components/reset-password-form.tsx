"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { updatePassword, type FormState } from "../actions";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(updatePassword, {});

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage>{state.error}</FormMessage>
      <Field label="New password" name="password" type="password" autoComplete="new-password" required
        hint="At least 8 characters, with a letter and a number" error={state.fieldErrors?.password} />
      <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required
        error={state.fieldErrors?.confirm} />
      <Button type="submit" pending={pending}>Update password</Button>
    </form>
  );
}
