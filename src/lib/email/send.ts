import "server-only";

/**
 * Sends one email through Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email).
 * Needs RESEND_API_KEY; the sender defaults to the verified sir-p.codes domain.
 */
export type Email = { to: string; subject: string; html: string; text: string };

export class EmailNotConfiguredError extends Error {
  constructor() {
    super("RESEND_API_KEY is not set");
  }
}

const DEFAULT_FROM = "Eat Easy <hello@sir-p.codes>";

export async function sendEmail({ to, subject, html, text }: Email): Promise<{ id: string }> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new EmailNotConfiguredError();

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || DEFAULT_FROM, to: [to], subject, html, text }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend rejected the email (${res.status}): ${body.slice(0, 300)}`);
  }
  return (await res.json()) as { id: string };
}
