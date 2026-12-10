"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authSchema } from "@/lib/validation";
import { siteUrl } from "@/lib/utils";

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
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  const next = fd.get("next");
  redirect(next ? safeNext(next) : profile?.role === "admin" ? "/admin" : "/dashboard");
}

export async function signUp(_: AuthState, fd: FormData): Promise<AuthState> {
  const parsed = authSchema.safeParse({ email: fd.get("email"), password: fd.get("password"), fullName: fd.get("fullName") || undefined });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName }, emailRedirectTo: `${siteUrl()}/auth/callback?next=/dashboard/company` },
  });
  if (error) return { error: error.message };
  if (data.session) redirect("/dashboard/company");
  return { message: "Check your email to confirm your account, then sign in to create your company profile." };
}

export async function requestPasswordReset(_: AuthState, fd: FormData): Promise<AuthState> {
  const email = String(fd.get("email") ?? "");
  if (!email.includes("@")) return { error: "Enter your email address first." };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/callback?next=/dashboard/account` });
  return { message: "If that email has an account, a reset link is on its way." };
}

export async function updatePassword(_: AuthState, fd: FormData): Promise<AuthState> {
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { error: error.message } : { message: "Password updated." };
}
