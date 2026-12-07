import { describe, expect, it } from "vitest";
import { orderReady, orderReceipt } from "@/lib/email/templates";

describe("orderReceipt email template", () => {
  it("renders itemized receipt, escapes HTML in dish names, and links to order tracking", () => {
    const email = orderReceipt({
      to: "ada@example.com",
      siteUrl: "https://eateasy.app",
      customerName: "Ada Okafor",
      orderId: "ord-123",
      reference: "EE-ABCDEF123456",
      restaurantName: "Flame & <Smoke>",
      currency: "NGN",
      items: [
        { name: "Jollof <Special>", quantity: 2, lineTotalKobo: 800_000, options: ["Extra Plantain"] },
      ],
      subtotalKobo: 800_000,
      discountKobo: 100_000,
      taxKobo: 52_500,
      tipKobo: 50_000,
      totalKobo: 802_500,
      deliveryAddress: "14 Victoria Island",
      scheduledFor: "2026-12-08T13:00:00Z",
      pointsEarned: 70,
    });

    expect(email.subject).toBe("Order confirmed #123456 · Flame & <Smoke>");
    expect(email.html).toContain("Order confirmed, Ada!");
    expect(email.html).toContain("Jollof &lt;Special&gt;");
    expect(email.html).toContain("Flame &amp; &lt;Smoke&gt;");
    expect(email.html).toContain("https://eateasy.app/orders/ord-123");
    expect(email.html).toContain("+70 reward points");
    expect(email.text).toContain("Discount:");
    expect(email.text).toContain("Scheduled for:");
  });
});

describe("orderReady email template", () => {
  it("renders pickup and delivery copy accurately", () => {
    const pickup = orderReady({
      to: "ada@example.com",
      siteUrl: "https://eateasy.app",
      customerName: "Ada Okafor",
      orderId: "ord-123",
      reference: "EE-ABCDEF123456",
      restaurantName: "Lagos Flame",
      deliveryAddress: null,
    });
    expect(pickup.subject).toBe("Your order #123456 from Lagos Flame is ready!");
    expect(pickup.text).toContain("Ready for pickup at: Lagos Flame");

    const delivery = orderReady({
      to: "ada@example.com",
      siteUrl: "https://eateasy.app",
      customerName: null,
      orderId: "ord-123",
      reference: "EE-ABCDEF123456",
      restaurantName: "Lagos Flame",
      deliveryAddress: "20 Lekki Phase 1",
    });
    expect(delivery.html).toContain("Your food is ready!");
    expect(delivery.text).toContain("Handing off for delivery to: 20 Lekki Phase 1");
  });
});

