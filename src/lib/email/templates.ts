import { formatMoney } from "@/lib/money";
import type { Email } from "./send";
import { block, escape, layout } from "./layout";

/**
 * Eat Easy's transactional emails. Each returns subject, HTML and a plain-text part.
 * Preview them in development at /dev/emails.
 */

type Base = { to: string; siteUrl: string };

const firstName = (name?: string | null) => name?.trim().split(/\s+/)[0] || null;

export function verifyEmail({ to, siteUrl, name, code, link }: Base & { name?: string | null; code: string; link: string }): Email {
  const hi = firstName(name);
  return {
    to,
    subject: `${code} is your Eat Easy code`,
    html: layout({
      siteUrl,
      preheader: `Your code is ${code}. Confirm your email to start ordering.`,
      body: [
        block.heading(hi ? `Welcome, ${hi}!` : "Confirm your email"),
        block.paragraph("Enter this code on the verification screen to finish setting up your account."),
        block.code(code),
        block.paragraph("Or confirm with one tap:"),
        block.button("Confirm my email", link),
        block.divider(),
        block.fallbackLink(link),
      ].join(""),
      footnote: `You're getting this because ${escape(to)} was used to sign up for Eat Easy. If that wasn't you, ignore this email and no account will be activated.`,
    }),
    text: [
      hi ? `Welcome, ${hi}!` : "Confirm your email",
      "",
      `Your Eat Easy code is ${code}. It expires in 1 hour.`,
      "",
      `Or confirm with this link: ${link}`,
      "",
      "If you didn't sign up, ignore this email.",
    ].join("\n"),
  };
}

export function resetPassword({ to, siteUrl, link }: Base & { link: string }): Email {
  return {
    to,
    subject: "Reset your Eat Easy password",
    html: layout({
      siteUrl,
      preheader: "Choose a new password. The link expires in 1 hour.",
      body: [
        block.heading("Reset your password"),
        block.paragraph("Someone asked to reset the password for your Eat Easy account. Tap below to choose a new one. The link works once and expires in 1 hour."),
        block.button("Choose a new password", link),
        block.divider(),
        block.fallbackLink(link),
      ].join(""),
      footnote: "Didn't ask for this? Ignore this email. Your password stays the same.",
    }),
    text: [
      "Reset your password",
      "",
      `Choose a new password here (expires in 1 hour): ${link}`,
      "",
      "Didn't ask for this? Ignore this email. Your password stays the same.",
    ].join("\n"),
  };
}

/** Sent when someone signs up with an address that already has an account, instead of revealing that on screen. */
export function accountExists({ to, siteUrl }: Base): Email {
  const login = `${siteUrl}/login`;
  const reset = `${siteUrl}/forgot-password`;
  return {
    to,
    subject: "You already have an Eat Easy account",
    html: layout({
      siteUrl,
      preheader: "Someone tried to sign up with your email. You can just log in.",
      body: [
        block.heading("You already have an account"),
        block.paragraph(`Someone just tried to create an Eat Easy account with <strong>${escape(to)}</strong>, but you already have one. No new account was made.`),
        block.button("Log in", login),
        block.paragraph(`Forgot your password? <a href="${escape(reset)}" style="color:#615793;font-weight:700">Reset it here</a>.`),
      ].join(""),
      footnote: "If this wasn't you, you can ignore this email. Your account hasn't changed.",
    }),
    text: [
      "You already have an Eat Easy account",
      "",
      `Someone tried to sign up with ${to}, but you already have an account. No new account was made.`,
      "",
      `Log in: ${login}`,
      `Reset your password: ${reset}`,
    ].join("\n"),
  };
}

export function orderReceipt({
  to,
  siteUrl,
  customerName,
  orderId,
  reference,
  restaurantName,
  currency,
  items,
  subtotalKobo,
  discountKobo,
  taxKobo,
  tipKobo,
  totalKobo,
  deliveryAddress,
  scheduledFor,
  pointsEarned,
  trackPath,
}: Base & {
  customerName?: string | null;
  orderId: string;
  reference: string;
  restaurantName: string;
  currency: string;
  items: { name: string; quantity: number; lineTotalKobo: number; options?: string[] }[];
  subtotalKobo: number;
  discountKobo: number;
  taxKobo: number;
  tipKobo: number;
  totalKobo: number;
  deliveryAddress: string | null;
  scheduledFor: string | null;
  pointsEarned: number;
  trackPath?: string;
}): Email {
  const hi = firstName(customerName);
  const trackUrl = `${siteUrl}${trackPath ?? `/orders/${orderId}`}`;
  const shortRef = `#${reference.slice(-6)}`;

  const itemRowsHtml = items
    .map((item) => {
      const opts = item.options?.length ? `<div class="ee-muted" style="font-size:12px;color:#8e8ea9">${escape(item.options.join(", "))}</div>` : "";
      return `<tr>
        <td class="ee-body" style="padding:8px 0;font:600 14px/1.4 'Mulish','Segoe UI',sans-serif;color:#4a4a6a;border-bottom:1px solid #eaeaef">
          ${item.quantity} × ${escape(item.name)}${opts}
        </td>
        <td class="ee-ink" align="right" style="padding:8px 0;font:700 14px/1.4 'Mulish','Segoe UI',sans-serif;color:#212134;border-bottom:1px solid #eaeaef;white-space:nowrap">
          ${escape(formatMoney(item.lineTotalKobo, currency))}
        </td>
      </tr>`;
    })
    .join("");

  const summaryHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px">
      ${itemRowsHtml}
      <tr><td class="ee-muted" style="padding:8px 0 2px;font:400 13px/1.4 sans-serif;color:#8e8ea9">Subtotal</td><td class="ee-body" align="right" style="padding:8px 0 2px;font:600 13px/1.4 sans-serif;color:#4a4a6a">${escape(formatMoney(subtotalKobo, currency))}</td></tr>
      ${discountKobo > 0 ? `<tr><td style="padding:2px 0;font:600 13px/1.4 sans-serif;color:#059669">Discount</td><td align="right" style="padding:2px 0;font:600 13px/1.4 sans-serif;color:#059669">-${escape(formatMoney(discountKobo, currency))}</td></tr>` : ""}
      <tr><td class="ee-muted" style="padding:2px 0;font:400 13px/1.4 sans-serif;color:#8e8ea9">VAT</td><td class="ee-body" align="right" style="padding:2px 0;font:600 13px/1.4 sans-serif;color:#4a4a6a">${escape(formatMoney(taxKobo, currency))}</td></tr>
      ${tipKobo > 0 ? `<tr><td class="ee-muted" style="padding:2px 0;font:400 13px/1.4 sans-serif;color:#8e8ea9">Tip</td><td class="ee-body" align="right" style="padding:2px 0;font:600 13px/1.4 sans-serif;color:#4a4a6a">${escape(formatMoney(tipKobo, currency))}</td></tr>` : ""}
      <tr><td class="ee-ink" style="padding:10px 0 0;font:800 16px/1.4 sans-serif;color:#212134">Total paid</td><td class="ee-ink" align="right" style="padding:10px 0 0;font:800 16px/1.4 sans-serif;color:#212134">${escape(formatMoney(totalKobo, currency))}</td></tr>
    </table>`;

  const schedFmt = scheduledFor
    ? new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" }).format(
        new Date(scheduledFor),
      )
    : null;

  const fulfillmentCopy = deliveryAddress
    ? `Delivering to <strong>${escape(deliveryAddress)}</strong>.`
    : `Pickup at <strong>${escape(restaurantName)}</strong>.`;

  return {
    to,
    subject: `Order confirmed ${shortRef} · ${restaurantName}`,
    html: layout({
      siteUrl,
      preheader: `We've sent your order (${shortRef}) to ${restaurantName}. Total: ${formatMoney(totalKobo, currency)}.`,
      body: [
        block.heading(hi ? `Order confirmed, ${hi}!` : "Order confirmed!"),
        block.paragraph(
          `Your order <strong>${escape(shortRef)}</strong> has been sent to <strong>${escape(restaurantName)}</strong>.`,
        ),
        block.paragraph(fulfillmentCopy),
        schedFmt ? block.paragraph(`<strong>Scheduled for:</strong> ${escape(schedFmt)}`) : "",
        summaryHtml,
        pointsEarned > 0
          ? block.paragraph(`You earned <strong>+${pointsEarned} reward ${pointsEarned === 1 ? "point" : "points"}</strong> on this order.`)
          : "",
        block.button("Track your order", trackUrl),
        block.divider(),
        block.fallbackLink(trackUrl),
      ].join(""),
      footnote: `Order reference: ${escape(reference)}.`,
    }),
    text: [
      hi ? `Order confirmed, ${hi}!` : "Order confirmed!",
      `Order ${shortRef} from ${restaurantName}`,
      "",
      ...items.map((i) => `- ${i.quantity}x ${i.name}: ${formatMoney(i.lineTotalKobo, currency)}`),
      "",
      `Subtotal: ${formatMoney(subtotalKobo, currency)}`,
      ...(discountKobo > 0 ? [`Discount: -${formatMoney(discountKobo, currency)}`] : []),
      `VAT: ${formatMoney(taxKobo, currency)}`,
      ...(tipKobo > 0 ? [`Tip: ${formatMoney(tipKobo, currency)}`] : []),
      `Total paid: ${formatMoney(totalKobo, currency)}`,
      "",
      deliveryAddress ? `Delivering to: ${deliveryAddress}` : `Pickup at: ${restaurantName}`,
      ...(schedFmt ? [`Scheduled for: ${schedFmt}`] : []),
      ...(pointsEarned > 0 ? [`Points earned: +${pointsEarned} pts`] : []),
      "",
      `Track your order: ${trackUrl}`,
    ].join("\n"),
  };
}

export function orderReady({
  to,
  siteUrl,
  customerName,
  orderId,
  reference,
  restaurantName,
  deliveryAddress,
  trackPath,
}: Base & {
  customerName?: string | null;
  orderId: string;
  reference: string;
  restaurantName: string;
  deliveryAddress: string | null;
  trackPath?: string;
}): Email {
  const hi = firstName(customerName);
  const trackUrl = `${siteUrl}${trackPath ?? `/orders/${orderId}`}`;
  const shortRef = `#${reference.slice(-6)}`;

  const detail = deliveryAddress
    ? `The kitchen finished preparing your meal and is handing it off for delivery to <strong>${escape(deliveryAddress)}</strong>.`
    : `Your order is packed and waiting at <strong>${escape(restaurantName)}</strong> for pickup.`;

  return {
    to,
    subject: `Your order ${shortRef} from ${restaurantName} is ready!`,
    html: layout({
      siteUrl,
      preheader: `${restaurantName} marked your order ${shortRef} as ready.`,
      body: [
        block.heading(hi ? `Your food is ready, ${hi}!` : "Your food is ready!"),
        block.paragraph(
          `<strong>${escape(restaurantName)}</strong> just marked order <strong>${escape(shortRef)}</strong> ready.`,
        ),
        block.paragraph(detail),
        block.button("View live order", trackUrl),
        block.divider(),
        block.fallbackLink(trackUrl),
      ].join(""),
      footnote: `Order reference: ${escape(reference)}.`,
    }),
    text: [
      hi ? `Your food is ready, ${hi}!` : "Your food is ready!",
      `${restaurantName} marked order ${shortRef} ready.`,
      deliveryAddress
        ? `Handing off for delivery to: ${deliveryAddress}`
        : `Ready for pickup at: ${restaurantName}`,
      "",
      `View live order: ${trackUrl}`,
    ].join("\n"),
  };
}
