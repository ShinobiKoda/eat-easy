"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Refreshes active order tracking: uses Supabase Realtime for signed-in owners
 * and lightweight polling for guest tracking links.
 */
export function LiveOrderUpdates({ orderId, isGuest = false }: { orderId: string; isGuest?: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (isGuest) {
      const timer = setInterval(() => {
        if (typeof document === "undefined" || document.visibilityState === "visible") {
          router.refresh();
        }
      }, 8000);
      return () => clearInterval(timer);
    }

    const supabase = createClient();
    const channel = supabase
      .channel(`order:${orderId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` }, () =>
        router.refresh(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId, isGuest, router]);

  return null;
}
