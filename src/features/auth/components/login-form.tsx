"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { login, type FormState } from "../actions";
import { Divider, GoogleButton } from "./google-button";

const ERRORS: Record<string, string> = {
  link: "That link is invalid or has expired. Please try again.",
  oauth: "Google sign-in didn't work. Please try again.",
};

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? undefined;
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const error = state.error ?? ERRORS[params.get("error") ?? ""];

  return (
    <>
      <GoogleButton next={next} />
      <Divider />
      <form action={action} className="flex flex-col gap-5" noValidate>
        {next && <input type="hidden" name="next" value={next} />}
        <FormMessage>{error}</FormMessage>
        <Field label="Email" name="email" type="email" autoComplete="email" required
          defaultValue={state.values?.email} error={state.fieldErrors?.email} />
        <div className="flex flex-col gap-2">
          <Field label="Password" name="password" type="password" autoComplete="current-password" required
            error={state.fieldErrors?.password} />
          <Link href="/forgot-password" className="self-end text-sm font-semibold text-plum-500 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" pending={pending}>Log in</Button>
      </form>
    </>
  );
}
