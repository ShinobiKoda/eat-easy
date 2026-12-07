"use client";

import { clsx } from "clsx";
import { useState, useSyncExternalStore } from "react";
import {
  getBrowserNotificationState,
  requestBrowserNotifications,
  setBrowserNotificationsEnabled,
  showBrowserNotification,
  type BrowserNotificationState,
} from "@/lib/browser-notifications";

const SERVER_SNAPSHOT: BrowserNotificationState = {
  supported: false,
  permission: "unsupported",
  enabled: false,
};

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("focus", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("focus", callback);
  };
}

let cachedJson = "";
let cachedSnap: BrowserNotificationState = SERVER_SNAPSHOT;

function getClientSnapshot(): BrowserNotificationState {
  const next = getBrowserNotificationState();
  const key = `${next.supported}|${next.permission}|${next.enabled}`;
  if (key !== cachedJson) {
    cachedJson = key;
    cachedSnap = next;
  }
  return cachedSnap;
}

export function NotificationToggle({
  variant = "compact",
}: {
  variant?: "compact" | "card";
}) {
  const state = useSyncExternalStore(subscribe, getClientSnapshot, () => SERVER_SNAPSHOT);
  const [bump, setBump] = useState(0);
  const [busy, setBusy] = useState(false);

  if (!state.supported) {
    if (variant === "compact") return null;
    return (
      <p className="rounded-2xl bg-fill/60 p-4 text-xs text-fg-subtle">
        Browser notifications are not supported in this browser.
      </p>
    );
  }

  async function handleToggle() {
    if (busy) return;
    setBusy(true);
    try {
      if (state.enabled) {
        setBrowserNotificationsEnabled(false);
        setBump((b) => b + 1);
      } else {
        await requestBrowserNotifications();
        setBump((b) => b + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  function handleTest() {
    showBrowserNotification({
      title: "Eat Easy alerts are live 🔔",
      body: "We'll ping you right away when your food is ready or handed over.",
      tag: "eat-easy:test",
      url: "/orders",
    });
  }

  void bump;

  if (variant === "compact") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy || state.permission === "denied"}
          onClick={handleToggle}
          title={
            state.permission === "denied"
              ? "Notifications are blocked in your browser site settings"
              : undefined
          }
          className={clsx(
            "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition disabled:opacity-55",
            state.enabled
              ? "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30 dark:text-emerald-300"
              : "bg-surface text-fg-muted ring-1 ring-line hover:bg-hover hover:text-fg",
          )}
        >
          <span aria-hidden>{state.enabled ? "🔔" : "🔕"}</span>
          <span>
            {state.permission === "denied"
              ? "Alerts blocked in browser"
              : state.enabled
                ? "Browser alerts on"
                : "Enable browser alerts"}
          </span>
        </button>

        {state.enabled && (
          <button
            type="button"
            onClick={handleTest}
            className="text-xs font-semibold text-accent hover:underline"
          >
            Test
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-fill/40 p-4 ring-1 ring-line">
      <div>
        <p className="font-semibold text-fg">
          {state.permission === "denied"
            ? "Browser notifications blocked"
            : state.enabled
              ? "Browser notifications enabled"
              : "Get instant desktop & mobile browser alerts"}
        </p>
        <p className="mt-0.5 text-xs text-fg-subtle">
          {state.permission === "denied"
            ? "Allow notifications for this site in your browser settings to receive order-ready alerts."
            : "Receive a native alert the moment the kitchen marks your order ready or handed over."}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {state.enabled && (
          <button
            type="button"
            onClick={handleTest}
            className="h-10 rounded-xl bg-surface px-3.5 text-xs font-semibold text-accent ring-1 ring-line hover:bg-hover"
          >
            Test alert
          </button>
        )}
        <button
          type="button"
          disabled={busy || state.permission === "denied"}
          onClick={handleToggle}
          className={clsx(
            "h-10 rounded-xl px-4 text-xs font-semibold transition disabled:opacity-55",
            state.enabled
              ? "bg-surface text-fg ring-1 ring-line hover:bg-hover"
              : "bg-plum-500 text-white hover:bg-plum-700",
          )}
        >
          {state.enabled ? "Turn off" : "Enable alerts"}
        </button>
      </div>
    </div>
  );
}

