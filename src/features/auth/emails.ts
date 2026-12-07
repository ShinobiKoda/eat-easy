import "server-only";

import type { EmailOtpType } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email/send";
import { accountExists, resetPassword, verifyEmail } from "@/lib/email/templates";
import { getRequestOrigin } from "@/lib/request-origin";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Auth emails go out through Resend with our own templates instead of Supabase's mailer.
 * Supabase's admin generateLink creates the user / token without sending anything; we
 * then email the code and a link back to /auth/callback, which verifies the token hash.
 */

function callbackLink(siteUrl: string, tokenHash: string, type: EmailOtpType, next: string) {
  const url = new URL("/auth/callback", siteUrl);
  url.searchParams.set("token_hash", tokenHash);
  url.searchParams.set("type", type);
  url.searchParams.set("next", next);
  return url.toString();
}

export type SignupResult = { ok: true } | { ok: false; reason: "weak_password"; message: string } | { ok: false; reason: "failed" };

/** Creates an unconfirmed account and emails its code. An existing address gets a heads-up email instead. */
export async function createAccountAndEmail(input: { email: string; password: string; fullName: string; phone?: string }): Promise<SignupResult> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "signup",
    email: input.email,
    password: input.password,
    options: { data: { full_name: input.fullName, phone: input.phone } },
  });

  if (error) {
    if (error.code === "weak_password") return { ok: false, reason: "weak_password", message: error.message };
    if (error.code === "email_exists" || error.code === "user_already_exists") {
      // Same screen either way so the form can't be used to find out who has an account.
      await sendVerificationCode(input.email);
      return { ok: true };
    }
    console.error("[auth] generateLink(signup) failed", error.code, error.message);
    return { ok: false, reason: "failed" };
  }

  const siteUrl = await getRequestOrigin();
  const { email_otp, hashed_token, verification_type } = data.properties;
  await sendEmail(
    verifyEmail({
      to: input.email,
      siteUrl,
      name: input.fullName,
      code: email_otp,
      link: callbackLink(siteUrl, hashed_token, verification_type as EmailOtpType, "/home"),
    }),
  );
  return { ok: true };
}

/**
 * Emails a fresh verification code. If the address is already confirmed it gets the
 * "you already have an account" note; unknown addresses get nothing. The caller shows
 * the same message in every case.
 */
export async function sendVerificationCode(email: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) {
    if (error.status !== 404 && error.code !== "user_not_found") console.error("[auth] generateLink(magiclink) failed", error.code, error.message);
    return;
  }

  const siteUrl = await getRequestOrigin();
  if (data.user.email_confirmed_at) {
    await sendEmail(accountExists({ to: email, siteUrl }));
    return;
  }

  const { email_otp, hashed_token } = data.properties;
  await sendEmail(
    verifyEmail({
      to: email,
      siteUrl,
      name: data.user.user_metadata?.full_name as string | undefined,
      code: email_otp,
      link: callbackLink(siteUrl, hashed_token, "magiclink", "/home"),
    }),
  );
}

/** Emails a password-reset link. Unknown addresses get nothing, and the caller can't tell. */
export async function sendPasswordReset(email: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (error) {
    if (error.status !== 404 && error.code !== "user_not_found") console.error("[auth] generateLink(recovery) failed", error.code, error.message);
    return;
  }
  const siteUrl = await getRequestOrigin();
  await sendEmail(
    resetPassword({ to: email, siteUrl, link: callbackLink(siteUrl, data.properties.hashed_token, "recovery", "/reset-password") }),
  );
}
