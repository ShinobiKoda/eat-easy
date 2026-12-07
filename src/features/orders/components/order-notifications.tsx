import { getCurrentUser } from "@/lib/auth";
import { OrderStatusToast } from "./order-status-toast";

export async function OrderNotifications() {
  const user = await getCurrentUser();
  if (!user) return null;
  return <OrderStatusToast userId={user.id} />;
}

