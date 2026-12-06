import { Suspense } from "react";
import { ShellProvider } from "@/components/shell/shell-state";
import { Sidebar, SidebarSkeleton } from "@/components/shell/sidebar";
import { SidebarAccount } from "@/components/shell/sidebar-account";
import { TopBar, TopBarFallback } from "@/components/shell/top-bar";
import { CartButton } from "@/features/cart/components/cart-button";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShellProvider>
      <Sidebar>
        <Suspense fallback={<SidebarSkeleton />}>
          <SidebarAccount />
        </Suspense>
      </Sidebar>
      <div className="min-h-dvh transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:pl-[var(--sidebar-w)]">
        <Suspense fallback={<TopBarFallback />}>
          <TopBar actions={<CartButton />} />
        </Suspense>
        {children}
      </div>
    </ShellProvider>
  );
}
