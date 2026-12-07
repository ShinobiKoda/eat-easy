"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { byIp, byValue, rateLimit, type RateLimitRule } from "@/lib/rate-limit";
import { getRequestOrigin } from "@/lib/request-origin";
import { createClient } from "@/lib/supabase/server";
import { createAccountAndEmail, sendPasswordReset, sendVerificationCode } from "./emails";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  safeNext,
  signupSchema,
  verifySchema,
} from "./schemas";

export type FormState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

const MIN = 60;
// Per-IP limits stop floods from one machine; per-email limits stop one account being
// hammered from many machines. Counted before Supabase is ever called.
const LIMITS = {
  loginIp: { limit: 20, windowSeconds: 10 * MIN },
  loginEmail: { limit: 5, windowSeconds: 5 * MIN },
  signupIp: { limit: 5, windowSeconds: 60 * MIN },
  verifyIp: { limit: 10, windowSeconds: 10 * MIN },
  verifyEmail: { limit: 5, windowSeconds: 10 * MIN },
  resendIp: { limit: 5, windowSeconds: 10 * MIN },
  resendEmail: { limit: 3, windowSeconds: 10 * MIN },
  oauthIp: { limit: 20, windowSeconds: 10 * MIN },
  resetIp: { limit: 5, windowSeconds: 15 * MIN },
  resetEmail: { limit: 3, windowSeconds: 15 * MIN },
  updatePasswordIp: { limit: 10, windowSeconds: 15 * MIN },
} satisfies Record<string, RateLimitRule>;

function fieldErrors(error: z.ZodError) {
  return z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
}

/** Echo back non-secret inputs so the form keeps them after a failed submit. */
function keep(formData: FormData, ...names: string[]) {
  return Object.fromEntries(names.map((n) => [n, String(formData.get(n) ?? "")]));
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const ipLimit = await rateLimit("auth.login", [byIp()], LIMITS.loginIp);
  if (!ipLimit.ok) return { error: ipLimit.message, values: keep(formData, "email") };

  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values: keep(formData, "email") };

  const emailLimit = await rateLimit("auth.login", [byValue("email", parsed.data.email)], LIMITS.loginEmail);
  if (!emailLimit.ok) return { error: emailLimit.message, values: keep(formData, "email") };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.code === "email_not_confirmed") {
      redirect(`/verify?email=${encodeURIComponent(parsed.data.email)}`);
    }
    return { error: "Incorrect email or password", values: keep(formData, "email") };
  }

  redirect(safeNext(formData.get("next")));
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const values = keep(formData, "fullName", "email", "phone");
  const limit = await rateLimit("auth.signup", [byIp()], LIMITS.signupIp);
  if (!limit.ok) return { error: limit.message, values };

  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const { email, password, fullName, phone } = parsed.data;
  let sent = true;
  try {
    const result = await createAccountAndEmail({ email, password, fullName, phone });
    if (!result.ok) {
      if (result.reason === "weak_password") return { fieldErrors: { password: [result.message] }, values };
      return { error: "We couldn't create your account. Please try again.", values };
    }
  } catch (err) {
    // The account exists but the email didn't go out; the verify screen offers a resend.
    console.error("[auth] signup email failed", err);
    sent = false;
  }

  // Existing addresses land here too (they get an email instead), so the form can't reveal who has an account.
  redirect(`/verify?email=${encodeURIComponent(email)}${sent ? "" : "&error=send"}`);
}

export async function verifyEmail(_: FormState, formData: FormData): Promise<FormState> {
  const values = keep(formData, "email");
  const ipLimit = await rateLimit("auth.verify", [byIp()], LIMITS.verifyIp);
  if (!ipLimit.ok) return { error: ipLimit.message, values };

  const parsed = verifySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const emailLimit = await rateLimit("auth.verify", [byValue("email", parsed.data.email)], LIMITS.verifyEmail);
  if (!emailLimit.ok) return { error: emailLimit.message, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ ...parsed.data, type: "email" });
  if (error) return { error: "That code is invalid or has expired", values };

  redirect("/home");
}

export async function resendCode(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Enter a valid email address" };

  const [ipLimit, emailLimit] = await Promise.all([
    rateLimit("auth.resend", [byIp()], LIMITS.resendIp),
    rateLimit("auth.resend", [byValue("email", parsed.data.email)], LIMITS.resendEmail),
  ]);
  const blocked = [ipLimit, emailLimit].find((l) => !l.ok);
  if (blocked && !blocked.ok) return { error: blocked.message };

  try {
    await sendVerificationCode(parsed.data.email);
  } catch (err) {
    console.error("[auth] resend email failed", err);
    return { error: "We couldn't send the email. Please try again in a moment." };
  }
  return { success: "A new code is on its way" };
}

export async function signInWithGoogle(formData: FormData) {
  const limit = await rateLimit("auth.oauth", [byIp()], LIMITS.oauthIp);
  if (!limit.ok) redirect("/login?error=rate");

  const [supabase, origin] = await Promise.all([createClient(), getRequestOrigin()]);
  const next = safeNext(formData.get("next"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("[auth] signInWithGoogle failed", error?.message);
    redirect("/login?error=oauth");
  }
  redirect(data.url);
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const ipLimit = await rateLimit("auth.reset", [byIp()], LIMITS.resetIp);
  if (!ipLimit.ok) return { error: ipLimit.message, values: keep(formData, "email") };

  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values: keep(formData, "email") };

  const emailLimit = await rateLimit("auth.reset", [byValue("email", parsed.data.email)], LIMITS.resetEmail);
  if (!emailLimit.ok) return { error: emailLimit.message, values: keep(formData, "email") };

  try {
    await sendPasswordReset(parsed.data.email);
  } catch (err) {
    console.error("[auth] reset email failed", err);
    return { error: "We couldn't send the email. Please try again in a moment.", values: keep(formData, "email") };
  }

  // Same message whether or not the account exists.
  return { success: "If an account exists for that email, a reset link is on its way." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const limit = await rateLimit("auth.update-password", [byIp()], LIMITS.updatePasswordIp);
  if (!limit.ok) return { error: limit.message };

  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { fieldErrors: { password: ["Choose a different password"] } };
    if (error.code === "reauthentication_needed") {
      return { error: "For security, open the reset link from your email again." };
    }
    return { error: "We couldn't update your password. Please try again." };
  }

  redirect("/home");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
