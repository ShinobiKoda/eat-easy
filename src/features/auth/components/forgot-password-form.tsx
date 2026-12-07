"use client";

import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { requestPasswordReset } from "../actions";
import { forgotPasswordSchema } from "../schemas";
import { useValidatedAction } from "../use-validated-action";

export function ForgotPasswordForm() {
  const { state, pending, formProps, fieldErrors, error } = useValidatedAction(forgotPasswordSchema, requestPasswordReset);

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <FormMessage tone={state.success ? "success" : "error"}>{state.success ?? error}</FormMessage>
      <Field label="Email" name="email" type="email" autoComplete="email" required placeholder="you@example.com"
        defaultValue={state.values?.email} error={fieldErrors.email} />
      <Button type="submit" pending={pending}>Send reset link</Button>
    </form>
  );
}
