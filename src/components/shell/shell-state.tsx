"use client";

import { createContext, use, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { SIDEBAR_KEY } from "@/components/theme/theme";

type PageTitle = { title: string; description: string; back?: string } | null;

type Shell = {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  pageTitle: PageTitle;
  setPageTitle: (t: PageTitle) => void;
};

const ShellContext = createContext<Shell | null>(null);

export function ShellProvider({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pageTitle, setPageTitle] = useState<PageTitle>(null);
  return <ShellContext value={{ mobileOpen, setMobileOpen, pageTitle, setPageTitle }}>{children}</ShellContext>;
}

export function useShell() {
  const ctx = use(ShellContext);
  if (!ctx) throw new Error("useShell must be used inside <ShellProvider>");
  return ctx;
}

/** Lets a page name itself in the top bar, e.g. the restaurant it shows. Renders nothing. */
export function PageTitle({ title, description, back }: { title: string; description: string; back?: string }) {
  const { setPageTitle } = useShell();
  useEffect(() => {
    setPageTitle({ title, description, back });
    // Drop it when the page goes away so the next route gets its default heading.
    return () => setPageTitle(null);
  }, [title, description, back, setPageTitle]);
  return null;
}

// ---- desktop collapse, stored on <html data-sidebar> so CSS can lay out before React runs ----

function subscribeCollapsed(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-sidebar"] });
  return () => observer.disconnect();
}

export function useCollapsed() {
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    () => document.documentElement.dataset.sidebar === "collapsed",
    () => false,
  );
  const toggle = () => {
    const next = !collapsed;
    if (next) document.documentElement.dataset.sidebar = "collapsed";
    else delete document.documentElement.dataset.sidebar;
    try {
      if (next) localStorage.setItem(SIDEBAR_KEY, "collapsed");
      else localStorage.removeItem(SIDEBAR_KEY);
    } catch {}
  };
  return { collapsed, toggle };
}
