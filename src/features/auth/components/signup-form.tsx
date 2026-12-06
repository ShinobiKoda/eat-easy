"use client";

import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { signup } from "../actions";
import { signupSchema } from "../schemas";
import { useValidatedAction } from "../use-validated-action";

export function SignupForm() {
  const { state, pending, formProps, fieldErrors: e, error } = useValidatedAction(signupSchema, signup);
  const v = state.values ?? {};

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <FormMessage>{error}</FormMessage>
      <Field label="Full name" name="fullName" autoComplete="name" required placeholder="Ada Okafor"
        defaultValue={v.fullName} error={e.fullName} />
      <Field label="Email" name="email" type="email" autoComplete="email" required placeholder="you@example.com"
        defaultValue={v.email} error={e.email} />
      <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" placeholder="+234 801 234 5678"
        defaultValue={v.phone} error={e.phone} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required
        placeholder="Create a password" hint="At least 8 characters, with a letter and a number" error={e.password} />
      <Button type="submit" pending={pending}>Create account</Button>
      <p className="text-center text-xs text-fg-subtle">
        By creating an account you agree to our terms and privacy policy.
      </p>
    </form>
  );
}
