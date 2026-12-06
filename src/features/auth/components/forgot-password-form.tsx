"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { requestPasswordReset, type FormState } from "../actions";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, {});

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormMessage tone={state.success ? "success" : "error"}>{state.success ?? state.error}</FormMessage>
      <Field label="Email" name="email" type="email" autoComplete="email" required
        defaultValue={state.values?.email} error={state.fieldErrors?.email} />
      <Button type="submit" pending={pending}>Send reset link</Button>
    </form>
  );
}
