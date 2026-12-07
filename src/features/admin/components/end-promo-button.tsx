"use client";

import { useTransition } from "react";
import { endPromo } from "../actions";

export function EndPromoButton({ id, code }: { id: string; code: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm(`End ${code} now? Customers won't be able to use it.`) && start(async () => void (await endPromo(id)))}
      className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-60"
    >
      {pending ? "Ending…" : "End now"}
    </button>
  );
}
