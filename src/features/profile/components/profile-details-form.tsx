"use client";

import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { useValidatedAction } from "@/features/auth/use-validated-action";
import { updateProfileDetails } from "../actions";
import { profileDetailsSchema } from "../schemas";

type Props = {
  email: string;
  fullName: string | null;
  phone: string | null;
};

export function ProfileDetailsForm({ email, fullName, phone }: Props) {
  const { state, pending, formProps, fieldErrors, error } = useValidatedAction(
    profileDetailsSchema,
    updateProfileDetails,
  );

  return (
    <form {...formProps} className="flex flex-col gap-5">
      <FormMessage>{error}</FormMessage>
      <FormMessage tone="success">{error ? undefined : state.success}</FormMessage>

      <Field
        label="Full name"
        name="fullName"
        type="text"
        autoComplete="name"
        required
        defaultValue={state.values?.fullName ?? fullName ?? ""}
        placeholder="Your full name"
        error={fieldErrors.fullName}
      />

      <Field
        label="Phone number"
        name="phone"
        type="tel"
        autoComplete="tel"
        defaultValue={state.values?.phone ?? phone ?? ""}
        placeholder="+234 801 234 5678"
        hint="Used by couriers if they need to call on arrival"
        error={fieldErrors.phone}
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-fg-muted">Email address</span>
        <div className="flex h-12 items-center rounded-xl border border-line bg-fill/60 px-4 text-sm text-fg-muted">
          <span className="truncate">{email}</span>
        </div>
        <p className="text-sm text-fg-subtle">Email address is tied to your login</p>
      </div>

      <div className="flex justify-end">
        <Button type="submit" pending={pending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

