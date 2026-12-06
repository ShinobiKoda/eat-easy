"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function cancelOrder(orderId: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_my_order", { p_order_id: orderId });
  if (error) return { error: error.code === "P0001" ? error.message : "Couldn't cancel this order." };
  refresh();
  return {};
}
