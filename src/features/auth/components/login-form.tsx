"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { login } from "../actions";
import { loginSchema } from "../schemas";
import { useValidatedAction } from "../use-validated-action";
import { Divider, GoogleButton } from "./google-button";

const ERRORS: Record<string, string> = {
  link: "That link is invalid or has expired. Please try again.",
  oauth: "Google sign-in didn't work. Please try again.",
  rate: "Too many sign-in attempts. Please wait a few minutes and try again.",
};

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? undefined;
  const { state, pending, formProps, fieldErrors, error } = useValidatedAction(loginSchema, login);

  return (
    <>
      <GoogleButton next={next} />
      <Divider />
      <form {...formProps} className="flex flex-col gap-5">
        {next && <input type="hidden" name="next" value={next} />}
        <FormMessage>{error ?? ERRORS[params.get("error") ?? ""]}</FormMessage>
        <Field label="Email" name="email" type="email" autoComplete="email" required placeholder="you@example.com"
          defaultValue={state.values?.email} error={fieldErrors.email} />
        <div className="flex flex-col gap-2">
          <Field label="Password" name="password" type="password" autoComplete="current-password" required
            placeholder="Your password" error={fieldErrors.password} />
          <Link href="/forgot-password" className="self-end text-sm font-semibold text-plum-500 hover:underline dark:text-plum-300">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" pending={pending}>Log in</Button>
      </form>
    </>
  );
}
