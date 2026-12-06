import { clsx } from "clsx";
import { STATUS_LABEL, type OrderStatus } from "../data";

const TONE: Record<OrderStatus, string> = {
  pending_payment: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  paid: "bg-plum-50 text-plum-700 dark:bg-plum-700/40 dark:text-plum-50",
  preparing: "bg-brand-50 text-brand-600 dark:bg-brand-600/30 dark:text-brand-50",
  ready: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  completed: "bg-ink-100 text-ink-700 dark:bg-ink-700 dark:text-ink-100",
  cancelled: "bg-ink-100 text-ink-500 dark:bg-ink-700 dark:text-ink-300",
  payment_failed: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={clsx("rounded-full px-3 py-1 text-xs font-bold", TONE[status])}>{STATUS_LABEL[status]}</span>;
}
