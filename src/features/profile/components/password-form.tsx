"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { useValidatedAction } from "@/features/auth/use-validated-action";
import { changePassword } from "../actions";
import { changePasswordSchema, setPasswordSchema } from "../schemas";

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const formRef = useRef<HTMLFormElement>(null);
  const schema = hasPassword ? changePasswordSchema : setPasswordSchema;
  const { state, pending, formProps, fieldErrors, error } = useValidatedAction(schema, changePassword);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <form ref={formRef} {...formProps} className="flex flex-col gap-5">
      {!hasPassword && (
        <p className="rounded-2xl bg-fill p-4 text-sm text-fg-muted">
          You currently sign in with Google. You can add a password here if you&apos;d also like to sign in with email and password.
        </p>
      )}

      <FormMessage>{error}</FormMessage>
      <FormMessage tone="success">{error ? undefined : state.success}</FormMessage>

      {hasPassword && (
        <Field
          label="Current password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Enter your current password"
          error={fieldErrors.currentPassword}
        />
      )}

      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        placeholder="Create a new password"
        hint="At least 8 characters, with a letter and a number"
        error={fieldErrors.password}
      />

      <Field
        label="Confirm new password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        placeholder="Type it again"
        error={fieldErrors.confirm}
      />

      <div className="flex justify-end">
        <Button type="submit" pending={pending}>
          {hasPassword ? "Update password" : "Add password"}
        </Button>
      </div>
    </form>
  );
}

