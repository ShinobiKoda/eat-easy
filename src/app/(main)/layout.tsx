import { Suspense } from "react";
import { ShellProvider } from "@/components/shell/shell-state";
import { Sidebar, SidebarSkeleton } from "@/components/shell/sidebar";
import { SidebarAccount } from "@/components/shell/sidebar-account";
import { TopBar, TopBarFallback } from "@/components/shell/top-bar";
import { TopBarStatus } from "@/components/shell/top-bar-status";
import { CartButton } from "@/features/cart/components/cart-button";
import { DietarySync } from "@/features/dietary/components/dietary-sync";
import { FavoritesSync } from "@/features/favorites/components/favorites-sync";
import { LocationSync } from "@/features/location/components/location-sync";
import { OrderNotifications } from "@/features/orders/components/order-notifications";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShellProvider>
      <Suspense fallback={null}>
        <OrderNotifications />
      </Suspense>
      <Suspense fallback={null}>
        <FavoritesSync />
      </Suspense>
      <Suspense fallback={null}>
        <DietarySync />
      </Suspense>
      <Suspense fallback={null}>
        <LocationSync />
      </Suspense>
      <Sidebar>
        <Suspense fallback={<SidebarSkeleton />}>
          <SidebarAccount />
        </Suspense>
      </Sidebar>
      <div className="min-h-dvh transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:pl-[var(--sidebar-w)]">
        <Suspense fallback={<TopBarFallback />}>
          <TopBar
            actions={
              <>
                <Suspense fallback={null}>
                  <TopBarStatus />
                </Suspense>
                <CartButton />
              </>
            }
          />
        </Suspense>
        {children}
      </div>
    </ShellProvider>
  );
}
