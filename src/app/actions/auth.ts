"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authSchema } from "@/lib/validation";
import { requestOrigin } from "@/lib/site-origin";

export type AuthState = { error?: string; message?: string } | undefined;

function safeNext(n: unknown) {
  return typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard";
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
