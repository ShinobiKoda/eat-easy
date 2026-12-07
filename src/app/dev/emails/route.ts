import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { accountExists, orderReady, orderReceipt, resetPassword, verifyEmail } from "@/lib/email/templates";

/** Development-only preview of the transactional emails: /dev/emails?t=verify&format=text */
export function GET(request: NextRequest) {
  if (process.env.NODE_ENV === "production") notFound();

  const siteUrl = env.NEXT_PUBLIC_SITE_URL;
  const to = "ada@example.com";
  const link = `${siteUrl}/auth/callback?token_hash=preview&type=signup&next=/home`;
  const emails = {
    verify: verifyEmail({ to, siteUrl, name: "Ada Okafor", code: "482913", link }),
    reset: resetPassword({ to, siteUrl, link }),
    exists: accountExists({ to, siteUrl }),
    receipt: orderReceipt({
      to,
      siteUrl,
      customerName: "Ada Okafor",
      orderId: "00000000-0000-0000-0000-000000000001",
      reference: "EE-SAMPLE987654",
      restaurantName: "Lagos Flame",
      currency: "NGN",
      items: [
        { name: "Smoky Jollof Bowl", quantity: 2, lineTotalKobo: 960_000, options: ["Extra Plantain"] },
        { name: "Pepper Soup", quantity: 1, lineTotalKobo: 320_000 },
      ],
      subtotalKobo: 1_280_000,
      discountKobo: 128_000,
      taxKobo: 86_400,
      tipKobo: 100_000,
      totalKobo: 1_338_400,
      deliveryAddress: "14 Adeola Odeku St, Victoria Island",
      scheduledFor: null,
      pointsEarned: 115,
    }),
    ready: orderReady({
      to,
      siteUrl,
      customerName: "Ada Okafor",
      orderId: "00000000-0000-0000-0000-000000000001",
      reference: "EE-SAMPLE987654",
      restaurantName: "Lagos Flame",
      deliveryAddress: "14 Adeola Odeku St, Victoria Island",
    }),
  };

  const t = request.nextUrl.searchParams.get("t") as keyof typeof emails | null;
  const email = t ? emails[t] : undefined;
  if (!email) {
    const links = Object.keys(emails).map((k) => `<li><a href="?t=${k}">${k}</a> · <a href="?t=${k}&format=text">text</a></li>`).join("");
    return new Response(`<!doctype html><title>Email previews</title><body style="font:16px system-ui;padding:32px"><h1>Email previews</h1><ul>${links}</ul></body>`, {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
  if (request.nextUrl.searchParams.get("format") === "text") {
    return new Response(`Subject: ${email.subject}\n\n${email.text}`, { headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  return new Response(email.html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
