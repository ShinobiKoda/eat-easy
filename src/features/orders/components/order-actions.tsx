"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CookingLoader } from "@/components/ui/cooking-loader";
import { FormMessage } from "@/components/ui/field";
import { cancelOrder, checkPayment, resumePayment } from "../actions";

export function PendingPaymentActions({
  orderId,
  hasPaymentLink,
  guestToken,
}: {
  orderId: string;
  hasPaymentLink: boolean;
  guestToken?: string;
}) {
  const router = useRouter();
  const [paying, startPay] = useTransition();
  const [cancelling, startCancel] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <div className="flex flex-col gap-3">
      <FormMessage>{error}</FormMessage>
      <div className="flex flex-wrap gap-3">
        {hasPaymentLink && (
          <Button
            pending={paying}
            onClick={() =>
              startPay(async () => {
                setError(undefined);
                const res = await resumePayment(orderId, guestToken);
                if (res.url) window.location.assign(res.url);
                else if (res.error) setError(res.error);
                else router.refresh();
              })
            }
          >
            Complete payment
          </Button>
        )}
        <Button
          variant="secondary"
          pending={cancelling}
          onClick={() => startCancel(async () => setError((await cancelOrder(orderId, guestToken)).error))}
        >
          Cancel order
        </Button>
      </div>
    </div>
  );
}

const POLL_MS = 3000;
const MAX_TRIES = 20; // about a minute

/**
 * Shown when the customer lands back here from Paystack and the order isn't marked paid
 * yet: keeps asking Paystack for a minute instead of offering a dead checkout link.
 */
export function AwaitingPayment({
  orderId,
  hasPaymentLink,
  guestToken,
}: {
  orderId: string;
  hasPaymentLink: boolean;
  guestToken?: string;
}) {
  const router = useRouter();
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    let tries = 0;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (stopped) return;
      const { status } = await checkPayment(orderId, guestToken).catch(() => ({ status: "pending_payment" as const }));
      if (stopped) return;
      if (status !== "pending_payment") return router.refresh();
      if (++tries >= MAX_TRIES) return setGaveUp(true);
      timer = setTimeout(tick, POLL_MS);
    };
    timer = setTimeout(tick, 600);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [orderId, guestToken, router]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {gaveUp ? (
        <motion.div key="actions" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-col gap-3">
          <p className="text-fg-muted">
            Paystack hasn&apos;t confirmed this payment yet. If you paid, this page updates by itself once it does.
          </p>
          <PendingPaymentActions orderId={orderId} hasPaymentLink={hasPaymentLink} guestToken={guestToken} />
        </motion.div>
      ) : (
        <motion.div key="waiting" exit={{ opacity: 0 }} className="mt-4">
          <CookingLoader size={180} label="Confirming your payment…" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
