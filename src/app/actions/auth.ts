"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { authSchema } from "@/lib/validation";
import { requestOrigin } from "@/lib/site-origin";

export type AuthState = { error?: string; message?: string } | undefined;

function safeNext(n: unknown) {
  return typeof n === "string" && n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") && !/[\u0000-\u001f\u007f]/.test(n) ? n : "/dashboard";
}

export async function signIn(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = authSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: error.message === "Email not confirmed" ? "Confirm your email first: check your inbox for the link." : "Email or password is incorrect." };
  void data;
  const next = fd.get("next");
  // /dashboard sends each account to the right dashboard for its role
  redirect(next ? safeNext(next) : "/dashboard");
}

export async function signUp(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = authSchema.safeParse({ email: fd.get("email"), password: fd.get("password"), fullName: fd.get("fullName") || undefined });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Only these two are self-service; staff roles are granted by a super admin in the database.
  const accountType = fd.get("accountType") === "customer" ? "customer" : "company";
  const next = fd.get("next");
  const landing = next ? safeNext(next) : accountType === "company" ? "/dashboard/company/profile" : "/dashboard/customer";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName, account_type: accountType }, emailRedirectTo: `${await requestOrigin()}/auth/callback?next=${landing}` },
  });
  if (error) return { error: error.message };
  if (data.session) redirect(landing);
  return {
    message: accountType === "company"
      ? "Check your email to confirm your account, then sign in to create your company profile."
      : "Check your email to confirm your account, then sign in to save tours and track your enquiries.",
  };
}


// The OAuth callback uses the cookie for the requested destination, so the provider
// needs only the exact /auth/callback URL in its redirect allowlist.
export async function signInWithGoogle(_: AuthState, fd: FormData): Promise<AuthState> {
  const origin = await requestOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: origin + "/auth/callback", queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) return { error: "Google sign-in is unavailable right now. Please try email instead." };
  (await cookies()).set("tck_oauth_next", safeNext(fd.get("next")), { httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), path: "/auth/callback", maxAge: 600 });
  redirect(data.url);
}

async function sendMagicLink(fd: FormData, createAccount: boolean): Promise<AuthState> {
  const parsed = z.email("Enter a valid email address.").max(200).safeParse(String(fd.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid email address." };
  const accountType = fd.get("accountType") === "customer" ? "customer" : "company";
  const origin = await requestOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: createAccount,
      emailRedirectTo: origin + "/auth/callback",
      ...(createAccount ? { data: { account_type: accountType, full_name: String(fd.get("fullName") ?? "").trim().slice(0, 120) } } : {}),
    },
  });
  if (error && (error.status === 429 || error.code === "over_email_send_rate_limit")) return { error: "Too many requests. Please try again shortly." };
  if (error && createAccount) return { error: "We couldn’t send a sign-in link. Try again or use your password." };
  if (error && !["otp_disabled", "user_not_found", "signup_disabled"].includes(error.code ?? "")) return { error: "We couldn’t send a sign-in link. Please try again." };
  return { message: createAccount ? "Check your email for a secure link to finish creating your account." : "If an account exists for this email, a secure sign-in link is on its way. Check your inbox and spam folder." };
}

export async function requestMagicLink(_: AuthState, fd: FormData): Promise<AuthState> {
  return sendMagicLink(fd, false);
}

export async function signupMagicLink(_: AuthState, fd: FormData): Promise<AuthState> {
  return sendMagicLink(fd, true);
}

export async function requestPasswordReset(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = String(fd.get("email") ?? "");
  if (!email.includes("@")) return { error: "Enter your email address first." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await requestOrigin()}/auth/callback?next=/dashboard/account` });
  return { message: "If that email has an account, a reset link is on its way." };
}

export async function updatePassword(_: AuthState, fd: FormData): Promise<AuthState> {
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { error: error.message } : { message: "Password updated." };
}
