import { clsx } from "clsx";
import { useId, type ComponentProps } from "react";

export function Field({
  label,
  error,
  hint,
  className,
  ...props
}: ComponentProps<"input"> & { label: string; error?: string[] | string; hint?: string }) {
  const id = useId();
  const message = Array.isArray(error) ? error[0] : error;
  const describedBy = message ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={clsx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-ink-700 dark:text-ink-200">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={message ? true : undefined}
        aria-describedby={describedBy}
        {...props}
        className={clsx(
          "h-12 rounded-xl border bg-white px-4 text-ink-800 outline-none transition placeholder:text-ink-400",
          "focus:border-plum-500 focus:ring-2 focus:ring-plum-100",
          "dark:bg-ink-800 dark:text-ink-50 dark:focus:ring-plum-700",
          message ? "border-red-400" : "border-ink-200 dark:border-ink-700",
        )}
      />
      {message ? (
        <p id={`${id}-error`} className="text-sm text-red-600 dark:text-red-400">
          {message}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormMessage({ tone = "error", children }: { tone?: "error" | "success"; children?: string }) {
  if (!children) return null;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={clsx(
        "rounded-xl px-4 py-3 text-sm",
        tone === "error"
          ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
          : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
      )}
    >
      {children}
    </p>
  );
}
