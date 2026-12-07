import { clsx } from "clsx";
import Link from "next/link";
import { pageWindow } from "@/lib/pagination";

type BaseProps = {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  itemLabel?: string;
  hideWhenSinglePage?: boolean;
  className?: string;
};

type LinkProps = BaseProps & {
  hrefForPage: (page: number) => string;
  onPageChange?: never;
};

type CallbackProps = BaseProps & {
  onPageChange: (page: number) => void;
  hrefForPage?: never;
};

export type PaginationProps = LinkProps | CallbackProps;

function pluralize(label: string, count: number): string {
  if (count === 1) return label;
  if (label.endsWith("s") || label.endsWith("sh") || label.endsWith("ch")) return `${label}es`;
  if (label === "entry") return "entries";
  return `${label}s`;
}

/** Responsive pagination bar supporting either URL links or client-side callbacks. */
export function Pagination(props: PaginationProps) {
  const {
    page,
    totalPages,
    totalItems,
    pageSize,
    itemLabel = "item",
    hideWhenSinglePage = false,
    className,
  } = props;

  if (totalItems <= 0) return null;
  if (hideWhenSinglePage && totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);
  const windowItems = pageWindow(page, totalPages);

  const pillClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-xs font-semibold transition";

  function renderControl(targetPage: number, label: React.ReactNode, ariaLabel: string, active = false, disabled = false) {
    const classes = clsx(
      pillClass,
      active
        ? "bg-plum-500 text-white shadow-sm"
        : disabled
          ? "cursor-not-allowed bg-fill/60 text-fg-subtle opacity-60"
          : "bg-surface text-fg-muted ring-1 ring-line hover:bg-hover hover:text-fg",
    );

    if (disabled) {
      return (
        <span aria-disabled="true" aria-label={ariaLabel} className={classes}>
          {label}
        </span>
      );
    }

    if ("hrefForPage" in props && props.hrefForPage) {
      return (
        <Link
          href={props.hrefForPage(targetPage)}
          aria-label={ariaLabel}
          aria-current={active ? "page" : undefined}
          className={classes}
        >
          {label}
        </Link>
      );
    }

    return (
      <button
        type="button"
        onClick={() => props.onPageChange(targetPage)}
        aria-label={ariaLabel}
        aria-current={active ? "page" : undefined}
        className={classes}
      >
        {label}
      </button>
    );
  }

  return (
    <nav
      aria-label="Pagination"
      className={clsx("flex flex-wrap items-center justify-between gap-3 pt-2", className)}
    >
      <p className="text-xs font-medium text-fg-subtle tabular-nums">
        Showing <span className="font-semibold text-fg-muted">{start.toLocaleString()}</span>–
        <span className="font-semibold text-fg-muted">{end.toLocaleString()}</span> of{" "}
        <span className="font-semibold text-fg-muted">{totalItems.toLocaleString()}</span>{" "}
        {pluralize(itemLabel, totalItems)}
      </p>

      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          {renderControl(Math.max(1, page - 1), "← Prev", "Previous page", false, page <= 1)}

          <span className="px-2 text-xs font-semibold text-fg-muted tabular-nums sm:hidden">
            Page {page} of {totalPages}
          </span>

          <div className="hidden items-center gap-1 sm:flex">
            {windowItems.map((entry, idx) =>
              entry === "ellipsis" ? (
                <span key={`e-${idx}`} className="px-1.5 text-xs text-fg-subtle" aria-hidden>
                  …
                </span>
              ) : (
                <span key={entry}>
                  {renderControl(entry, entry, `Page ${entry}`, entry === page, false)}
                </span>
              ),
            )}
          </div>

          {renderControl(Math.min(totalPages, page + 1), "Next →", "Next page", false, page >= totalPages)}
        </div>
      )}
    </nav>
  );
}

