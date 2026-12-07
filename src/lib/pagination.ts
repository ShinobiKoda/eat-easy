/**
 * Pure pagination helpers shared by server data loaders, Route Handlers, and Client Components.
 */

export const MAX_PAGE = 10_000;

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  from: number;
  to: number;
  hasPrev: boolean;
  hasNext: boolean;
  startItem: number;
  endItem: number;
};

/** Parses a `?page=` query param cleanly, falling back to `1` on invalid input. */
export function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return 1;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(parsed, MAX_PAGE);
}

/** Computes clamped pagination metadata and inclusive Postgres `.range(from, to)` indices. */
export function paginateMeta(total: number, requestedPage: number, pageSize: number): PaginationMeta {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const safeTotal = Math.max(0, Math.floor(total));
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeSize));
  const page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), totalPages);
  const from = (page - 1) * safeSize;
  const to = from + safeSize - 1;

  return {
    page,
    pageSize: safeSize,
    total: safeTotal,
    totalPages,
    from,
    to,
    hasPrev: page > 1,
    hasNext: page < totalPages,
    startItem: safeTotal === 0 ? 0 : from + 1,
    endItem: Math.min(safeTotal, from + safeSize),
  };
}

/** Builds a compact page indicator list with at most 7 items, keeping edges and neighbors visible. */
export function pageWindow(current: number, totalPages: number): (number | "ellipsis")[] {
  const total = Math.max(1, Math.floor(totalPages));
  const cur = Math.min(Math.max(1, Math.floor(current)), total);

  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const out: (number | "ellipsis")[] = [1];

  if (cur <= 3) {
    out.push(2, 3, 4, "ellipsis", total);
    return out;
  }

  if (cur >= total - 2) {
    out.push("ellipsis", total - 3, total - 2, total - 1, total);
    return out;
  }

  out.push("ellipsis", cur - 1, cur, cur + 1, "ellipsis", total);
  return out;
}

/** Builds a path with clean search params, omitting empty values and page=1. */
export function buildPageHref(
  pathname: string,
  params: Record<string, string | number | undefined>,
  pageKey = "page",
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    if (key === pageKey && Number(value) === 1) continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

