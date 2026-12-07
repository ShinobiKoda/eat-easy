import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { STATUS_LABEL, type OrderStatus } from "@/features/orders/data";
import { createClient } from "@/lib/supabase/server";

export async function TopBarStatus() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="hidden items-center gap-2 lg:flex">
        <Link
          href="/assistant"
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 text-xs font-semibold text-accent transition hover:brightness-95"
          title="Try AI meal picks"
        >
          <span aria-hidden>✨</span>
          <span>Ask AI</span>
        </Link>
        <Link
          href="/signup"
          className="inline-flex h-10 items-center rounded-full bg-surface px-3.5 text-xs font-semibold text-fg shadow-xs ring-1 ring-line transition hover:bg-hover"
        >
          Sign up
        </Link>
      </div>
    );
  }

  const supabase = await createClient();
  const [orderRes, rewardRes] = await Promise.all([
    supabase
      .from("orders")
      .select("id, status")
      .eq("user_id", user.id)
      .in("status", ["paid", "preparing", "ready"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("reward_accounts")
      .select("points_balance")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const activeOrder = orderRes.data;
  const points = rewardRes.data?.points_balance ?? 0;

  return (
    <div className="hidden items-center gap-2 lg:flex">
      {activeOrder && (
        <Link
          href={`/orders/${activeOrder.id}`}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-surface px-3.5 text-xs font-semibold text-fg shadow-xs ring-1 ring-line transition hover:bg-hover"
          title="Track active order"
        >
          <span className="relative flex size-2" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
          <span>{STATUS_LABEL[activeOrder.status as OrderStatus]}</span>
        </Link>
      )}

      <Link
        href="/rewards"
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-xs font-semibold text-fg shadow-xs ring-1 ring-line transition hover:bg-hover"
        title="View rewards & points"
      >
        <span className="text-brand-500" aria-hidden>✦</span>
        <span className="tabular-nums">{points.toLocaleString()} pts</span>
      </Link>

      <Link
        href="/assistant"
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 text-xs font-semibold text-accent transition hover:brightness-95"
        title="Get meal recommendations"
      >
        <span aria-hidden>✨</span>
        <span>Ask AI</span>
      </Link>
    </div>
  );
}

