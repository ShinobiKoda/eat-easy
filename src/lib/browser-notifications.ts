"use client";

const STORAGE_KEY = "eat-easy:browser-notifs:v1";

export type BrowserNotificationState = {
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  enabled: boolean;
};

function readEnabledFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setBrowserNotificationsEnabled(enabled: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Ignore storage issues in restricted contexts.
  }
}

export function getBrowserNotificationState(): BrowserNotificationState {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return { supported: false, permission: "unsupported", enabled: false };
  }
  return {
    supported: true,
    permission: Notification.permission,
    enabled: Notification.permission === "granted" && readEnabledFlag(),
  };
}

export async function requestBrowserNotifications(): Promise<BrowserNotificationState> {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return { supported: false, permission: "unsupported", enabled: false };
  }

  let permission = Notification.permission;
  if (permission === "default") {
    try {
      permission = await Notification.requestPermission();
    } catch {
      return getBrowserNotificationState();
    }
  }

  const enabled = permission === "granted";
  setBrowserNotificationsEnabled(enabled);
  return { supported: true, permission, enabled };
}

export function showBrowserNotification({
  title,
  body,
  tag,
  url,
}: {
  title: string;
  body: string;
  tag?: string;
  url?: string;
}) {
  const state = getBrowserNotificationState();
  if (!state.supported || state.permission !== "granted" || !state.enabled) return;

  try {
    const n = new Notification(title, {
      body,
      tag,
      icon: "/icon.svg",
    });
    n.onclick = () => {
      window.focus();
      if (url) window.location.assign(url);
      n.close();
    };
  } catch {
    // Some mobile contexts disallow direct `new Notification` outside SW registration.
  }
}

