"use client";

import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { updatePassword } from "../actions";
import { resetPasswordSchema } from "../schemas";
import { useValidatedAction } from "../use-validated-action";

export function ResetPasswordForm() {
  const { pending, formProps, fieldErrors, error } = useValidatedAction(resetPasswordSchema, updatePassword);

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <FormMessage>{error}</FormMessage>
      <Field label="New password" name="password" type="password" autoComplete="new-password" required
        placeholder="Create a new password" hint="At least 8 characters, with a letter and a number" error={fieldErrors.password} />
      <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required
        placeholder="Type it again" error={fieldErrors.confirm} />
      <Button type="submit" pending={pending}>Update password</Button>
    </form>
  );
}
