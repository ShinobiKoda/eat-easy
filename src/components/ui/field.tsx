"use client";

import { clsx } from "clsx";
import { useId, useState, type ComponentProps } from "react";

export function Field({
  label,
  error,
  hint,
  className,
  type,
  ...props
}: ComponentProps<"input"> & { label: string; error?: string[] | string; hint?: string }) {
  const id = useId();
  const isPassword = type === "password";
  const [visible, setVisible] = useState(false);
  const message = Array.isArray(error) ? error[0] : error;
  const describedBy = message ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className={clsx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-ink-700 dark:text-ink-200">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && visible ? "text" : type}
          aria-invalid={message ? true : undefined}
          aria-describedby={describedBy}
          {...props}
          className={clsx(
            "h-12 w-full rounded-xl border bg-white px-4 text-ink-800 outline-none transition placeholder:text-ink-400",
            "focus:border-plum-500 focus:ring-2 focus:ring-plum-100",
            "dark:bg-ink-800 dark:text-ink-50 dark:focus:ring-plum-700",
            message ? "border-red-400" : "border-ink-200 dark:border-ink-700",
            isPassword && "pr-12",
          )}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            aria-controls={id}
            className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-lg text-ink-400 transition hover:text-ink-700 focus-visible:outline-2 focus-visible:outline-plum-500 dark:hover:text-ink-100"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
              {!visible && <path d="M3 3l18 18" />}
            </svg>
          </button>
        )}
      </div>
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
