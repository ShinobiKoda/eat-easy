import { getCurrentUser } from "@/lib/auth";
import { SidebarPanel } from "./sidebar";

/** Loads the signed-in user (cookies, so it streams inside Suspense) and renders the panel. */
export async function SidebarAccount() {
  const user = await getCurrentUser();
  return (
    <SidebarPanel
      user={user && { name: user.fullName || user.email.split("@")[0], email: user.email, avatarUrl: user.avatarUrl, role: user.role }}
    />
  );
}
