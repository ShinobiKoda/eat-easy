"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setUserRole } from "../actions";

export function RoleSelect({ userId, role, disabled, label }: { userId: string; role: string; disabled?: boolean; label: string }) {
  const [value, setValue] = useOptimistic(role);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-col items-end gap-1">
      <label>
        <span className="sr-only">Role for {label}</span>
        <select
          value={value}
          disabled={disabled || pending}
          onChange={(e) => {
            const next = e.target.value;
            if (next === "admin" && !confirm(`Give ${label} full admin access?`)) return;
            setError(undefined);
            start(async () => {
              setValue(next);
              const res = await setUserRole(userId, next);
              if (res.error) setError(res.error);
            });
          }}
          className="h-9 rounded-xl bg-white px-3 text-sm font-semibold ring-1 ring-ink-200 disabled:opacity-60 dark:bg-ink-900 dark:ring-ink-700"
        >
          <option value="customer">Customer</option>
          <option value="staff">Staff</option>
          <option value="admin">Admin</option>
        </select>
      </label>
      {error && <span className="text-xs text-red-600" role="alert">{error}</span>}
    </div>
  );
}
