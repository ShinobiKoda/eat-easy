"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { sendOrderReadyEmail } from "@/features/orders/emails";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const input = z.object({
  orderId: z.uuid(),
  status: z.enum(["preparing", "ready", "completed", "cancelled"]),
});

export async function advanceOrder(orderId: string, status: string): Promise<{ error?: string }> {
  await requireRole("staff", "admin");
  const parsed = input.safeParse({ orderId, status });
  if (!parsed.success) return { error: "Invalid request" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("advance_order_status", {
    p_order_id: parsed.data.orderId,
    p_status: parsed.data.status,
  });
  if (error) return { error: error.code === "P0001" ? error.message : "Couldn't update the order" };

  if (parsed.data.status === "ready") {
    await sendOrderReadyEmail(parsed.data.orderId);
  }

  refresh();
  return {};
}
