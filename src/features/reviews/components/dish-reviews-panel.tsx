"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { buildPageHref } from "@/lib/pagination";
import { deleteDishReview, submitDishReview } from "../actions";
import type { DishReviewsPageData } from "../data";
import { StarRatingDisplay, StarRatingInput } from "./star-rating";

const dateFmt = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium" });
const TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

export function DishReviewsPanel({
  menuItemId,
  dishName,
  restaurantSlug,
  dishSlug,
  data,
}: {
  menuItemId: string;
  dishName: string;
  restaurantSlug: string;
  dishSlug: string;
  data: DishReviewsPageData;
}) {
  const [rating, setRating] = useState<number>(data.myReview?.rating ?? 5);
  const [comment, setComment] = useState<string>(data.myReview?.comment ?? "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setNotice(null);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setError("You're offline. Reconnect to publish your review.");
      return;
    }

    setSaving(true);
    try {
      const res = await withTimeout(submitDishReview({ menuItemId, rating, comment }), TIMEOUT_MS);
      setSaving(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice(data.myReview ? "Your review was updated." : "Thanks! Your verified review is live.");
    } catch {
      setSaving(false);
      setError("Network error while saving your review. Please try again.");
    }
  }

  async function handleDelete() {
    if (!data.myReview || deleting) return;
    setError(null);
    setNotice(null);

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setError("You're offline. Reconnect to delete your review.");
      return;
    }

    setDeleting(true);
    try {
      const res = await withTimeout(deleteDishReview(data.myReview.id), TIMEOUT_MS);
      setDeleting(false);
      setConfirmDelete(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setRating(5);
      setComment("");
      setNotice("Your review was removed.");
    } catch {
      setDeleting(false);
      setConfirmDelete(false);
      setError("Network error while deleting your review. Please try again.");
    }
  }

  return (
    <section id="reviews" className="scroll-mt-24 flex flex-col gap-6 border-t border-line pt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-accent uppercase">Verified orders only</p>
          <h2 className="font-display text-2xl font-bold text-fg">Customer reviews</h2>
        </div>
        <span className="text-sm text-fg-subtle tabular-nums">
          {data.total === 0
            ? "No verified reviews yet"
            : `${data.distribution.average.toFixed(1)} avg · ${data.total} verified ${data.total === 1 ? "review" : "reviews"}`}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        {/* Left summary + form */}
        <div className="flex flex-col gap-5 rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
          {data.distribution.total > 0 && (
            <div className="flex flex-col gap-2">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const count = data.distribution.counts[star];
                const pct = Math.round((count / data.distribution.total) * 100);
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-8 font-semibold text-fg-muted tabular-nums">{star} ★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-fill">
                      <div className="h-full rounded-full bg-brand-400" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right text-fg-subtle tabular-nums">{count}</span>
                  </div>
                );
              })}
            </div>
          )}

          {data.canReview ? (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 border-t border-line pt-4">
              <div>
                <p className="font-display text-base font-bold text-fg">
                  {data.myReview ? `Edit your review for ${dishName}` : `Rate ${dishName}`}
                </p>
                <p className="text-xs text-fg-subtle">Verified purchaser badge is shown automatically.</p>
              </div>

              <StarRatingInput value={rating} onChange={setRating} disabled={saving || deleting} />

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-fg-muted">Comment (optional)</span>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="How were the portions, spice level, and freshness?"
                  className="rounded-2xl border border-line-strong bg-canvas p-3 text-sm text-fg outline-none focus:border-plum-500"
                />
              </label>

              {error && <FormMessage>{error}</FormMessage>}
              {notice && <FormMessage tone="success">{notice}</FormMessage>}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button type="submit" disabled={saving || deleting} className="h-10 px-5 text-sm">
                  {saving ? "Saving…" : data.myReview ? "Update review" : "Publish review"}
                </Button>

                {data.myReview &&
                  (confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleDelete}
                        className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {deleting ? "Deleting…" : "Confirm delete"}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-fg-muted hover:bg-hover"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={saving || deleting}
                      onClick={() => setConfirmDelete(true)}
                      className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                    >
                      Delete review
                    </button>
                  ))}
              </div>
            </form>
          ) : (
            <p className="rounded-2xl bg-fill/60 p-4 text-xs leading-relaxed text-fg-muted">
              {data.signedIn
                ? "Reviews are verified: once you complete an order containing this dish, you can rate it here."
                : "Log in after completing an order with this dish to leave a verified review."}
            </p>
          )}
        </div>

        {/* Right paginated verified reviews list */}
        <div className="flex flex-col gap-4">
          {data.reviews.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line-strong bg-surface p-10 text-center text-sm text-fg-subtle">
              Be the first verified diner to review {dishName}.
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-3">
                {data.reviews.map((rev) => {
                  const isMine = data.currentUserId === rev.userId;
                  return (
                    <li key={rev.id} className="rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-fg">{rev.reviewerName}</span>
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            Verified order
                          </span>
                          {isMine && (
                            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                              You
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <StarRatingDisplay rating={rev.rating} />
                          <span className="text-xs text-fg-subtle">{dateFmt.format(new Date(rev.createdAt))}</span>
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="mt-2.5 text-sm leading-relaxed text-fg-muted">{rev.comment}</p>
                      )}
                    </li>
                  );
                })}
              </ul>

              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                totalItems={data.total}
                pageSize={data.pageSize}
                itemLabel="review"
                hrefForPage={(nextPage) =>
                  `${buildPageHref(`/restaurants/${restaurantSlug}/${dishSlug}`, { reviewsPage: nextPage }, "reviewsPage")}#reviews`
                }
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

