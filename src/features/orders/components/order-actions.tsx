"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { cancelOrder } from "../actions";

export function PendingPaymentActions({ orderId, paymentUrl }: { orderId: string; paymentUrl: string | null }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <div className="flex flex-col gap-3">
      <FormMessage>{error}</FormMessage>
      <div className="flex flex-wrap gap-3">
        {paymentUrl && (
          <a href={paymentUrl} className="inline-flex h-12 items-center rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-6 font-semibold text-white shadow-sm hover:brightness-105">
            Complete payment
          </a>
        )}
        <Button
          variant="secondary"
          pending={pending}
          onClick={() => start(async () => setError((await cancelOrder(orderId)).error))}
        >
          Cancel order
        </Button>
      </div>
    </div>
  );
}
