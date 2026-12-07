"use client";

import { useActionState, useState, type FormEvent } from "react";
import { z } from "zod";
import type { FormState } from "./actions";

type FieldErrors = Record<string, string[] | undefined>;

/**
 * Wraps a form server action so the form is checked against the same zod schema in the
 * browser first. Invalid forms never send a request; the server still re-validates
 * everything, since the browser check is only a convenience.
 */
export function useValidatedAction(
  schema: z.ZodType,
  serverAction: (state: FormState, formData: FormData) => Promise<FormState>,
) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(serverAction, {});
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    const result = schema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (result.success) {
      setClientErrors(null);
      return; // let React run the server action
    }
    e.preventDefault();
    const errors = z.flattenError(result.error).fieldErrors as FieldErrors;
    setClientErrors(errors);
    const first = Object.keys(errors)[0];
    if (first) (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
  }

  /** Clears a field's error as soon as the person edits it. */
  function onChange(e: FormEvent<HTMLFormElement>) {
    const name = (e.target as HTMLInputElement).name;
    if (clientErrors?.[name]) setClientErrors({ ...clientErrors, [name]: undefined });
  }

  return {
    state,
    pending,
    formProps: { action: formAction, onSubmit, onChange, noValidate: true },
    fieldErrors: clientErrors ?? state.fieldErrors ?? {},
    // A server message from an earlier attempt is stale once the browser check fails.
    error: clientErrors ? undefined : state.error,
  };
}
