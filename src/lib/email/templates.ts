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
