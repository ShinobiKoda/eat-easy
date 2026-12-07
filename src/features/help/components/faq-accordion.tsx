"use client";

import { clsx } from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";

type Category = "All" | "Orders" | "Payments" | "Rewards" | "Account";

type FaqItem = {
  id: string;
  category: Exclude<Category, "All">;
  question: string;
  answer: string;
};

const CATEGORIES: Category[] = ["All", "Orders", "Payments", "Rewards", "Account"];

const FAQS: FaqItem[] = [
  {
    id: "place-order",
    category: "Orders",
    question: "How do I place an order?",
    answer:
      "Open Restaurants, pick a kitchen, tap any dish to customize add-ons and quantity, and add it to your cart. When you're ready, open your cart and continue to Checkout to pick delivery or pickup and pay securely with Paystack.",
  },
  {
    id: "track-order",
    category: "Orders",
    question: "How does live order tracking work?",
    answer:
      "Once Paystack confirms your payment, your order moves straight to the kitchen board. Your order page updates automatically in real time as staff move it from Order received → Preparing → Ready → Completed.",
  },
  {
    id: "cancel-order",
    category: "Orders",
    question: "Can I cancel an order?",
    answer:
      "You can cancel any order directly from its order page while it is still awaiting payment. Once an order is paid and sent to the kitchen, please contact support so we can coordinate with the kitchen and arrange a Paystack refund.",
  },
  {
    id: "paystack-methods",
    category: "Payments",
    question: "What payment methods are accepted?",
    answer:
      "All checkouts are processed securely by Paystack. You can pay by debit/credit card, bank transfer, or USSD. Eat Easy never stores raw card numbers or CVVs.",
  },
  {
    id: "pending-payment",
    category: "Payments",
    question: "What if I closed the Paystack page before finishing?",
    answer:
      "Open My orders and select the pending order. You can click 'Complete payment' to resume the Paystack checkout link, or 'Cancel order' if you want to adjust your cart and start fresh.",
  },
  {
    id: "rewards-points",
    category: "Rewards",
    question: "How do reward points and milestones work?",
    answer:
      "You earn 1 reward point for every ₦100 spent on food (after discounts) as soon as your payment is confirmed. Redeem points on the Rewards page for personal discount codes, and hit 15, 30, or 50 paid orders in a week to unlock automatic 5%, 10%, or 15% milestone coupons.",
  },
  {
    id: "welcome-coupon",
    category: "Rewards",
    question: "Where is my 30% welcome discount?",
    answer:
      "New accounts automatically receive a personal 30% off welcome coupon valid for 7 days. You can copy it from the welcome popup, view it anytime on the Rewards page, or tap it directly at Checkout.",
  },
  {
    id: "assistant",
    category: "Account",
    question: "How does the Smart Assistant pick dishes?",
    answer:
      "Tell the Smart Assistant your mood, budget range in naira, party size, and any cravings. It searches live menus across our restaurants on the server and saves your top dish picks so you can revisit or add them to your cart anytime.",
  },
  {
    id: "delivery-address",
    category: "Account",
    question: "How do I save or update my delivery address?",
    answer:
      "Go to Profile → Saved addresses (or add one inline during Checkout). You can type an address with autocomplete suggestions, use your device's current GPS location, and save up to 10 addresses with a default for one-tap checkout.",
  },
  {
    id: "data-security",
    category: "Account",
    question: "Is my account and payment data safe?",
    answer:
      "Yes. Order totals, coupons, and reward points are calculated and verified strictly on the server, sign-in uses short-lived encrypted sessions or Google OAuth, and all payments stay inside Paystack.",
  },
];

export function FaqAccordion() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("All");
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!q) return true;
      return item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
    });
  }, [query, category]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative flex-1">
          <span className="sr-only">Search help topics</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions (e.g. Paystack, points, address)…"
            className="h-12 w-full rounded-2xl border border-line-strong bg-surface px-4 text-sm text-fg outline-none transition placeholder:text-fg-subtle focus:border-plum-500 focus:ring-2 focus:ring-plum-100 dark:focus:ring-plum-700"
          />
        </label>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by topic">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
              className={clsx(
                "rounded-full px-3.5 py-2 text-xs font-semibold transition",
                category === cat
                  ? "bg-plum-500 text-white"
                  : "bg-surface text-fg-muted ring-1 ring-line hover:text-fg",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-8 text-center">
          <p className="font-semibold text-fg">No matching questions</p>
          <p className="mt-1 text-sm text-fg-subtle">Try another keyword or clear your topic filter.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            return (
              <div key={item.id} className="overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-hover"
                >
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold tracking-wide text-accent uppercase">
                      {item.category}
                    </span>
                    <p className="mt-0.5 font-display text-base font-bold text-fg">{item.question}</p>
                  </div>
                  <span
                    aria-hidden
                    className={clsx(
                      "grid size-8 shrink-0 place-items-center rounded-full bg-fill text-fg-muted transition-transform duration-200",
                      isOpen && "rotate-180",
                    )}
                  >
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-line px-5 py-4 text-sm leading-relaxed text-fg-muted">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

