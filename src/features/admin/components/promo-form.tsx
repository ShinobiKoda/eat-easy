"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FormMessage } from "@/components/ui/field";
import { createPromo, type PromoFormState } from "../actions";

export function PromoForm({ defaultExpiry }: { defaultExpiry: string }) {
  const [state, action, pending] = useActionState<PromoFormState, FormData>(createPromo, {});
  const e = state.fieldErrors ?? {};

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2">
        <FormMessage tone={state.success ? "success" : "error"}>{state.success ?? state.error}</FormMessage>
      </div>
      <Field label="Code" name="code" placeholder="SUMMER20" required error={e.code} className="[&_input]:uppercase" />
      <Field label="Percent off" name="percentOff" type="number" min={1} max={100} required error={e.percentOff} />
      <Field label="Description" name="description" placeholder="20% off this weekend" required error={e.description} className="sm:col-span-2" />
      <Field label="Max discount (₦, optional)" name="maxDiscountNaira" type="number" min={0} error={e.maxDiscountNaira} />
      <Field label="Minimum order (₦, optional)" name="minSubtotalNaira" type="number" min={0} error={e.minSubtotalNaira} />
      <Field label="Total uses (optional)" name="usageLimit" type="number" min={1} hint="Each customer can use a code once" error={e.usageLimit} />
      <Field label="Expires" name="expiresAt" type="date" defaultValue={defaultExpiry} required error={e.expiresAt} />
      <div className="sm:col-span-2">
        <Button type="submit" pending={pending}>Create promo code</Button>
      </div>
    </form>
  );
}
