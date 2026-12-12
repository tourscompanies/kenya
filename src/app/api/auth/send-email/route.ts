import { NextResponse, type NextRequest } from "next/server";
import { Webhook } from "standardwebhooks";
import { createElement } from "react";
import { AuthEmail, authSubject, SecurityNotice, securityNoticeSubject, type AuthKind } from "@/emails/templates";
import { sendMail } from "@/lib/email";
import { isOwnOrigin } from "@/lib/site-origin";
import { siteUrl as fallbackSite } from "@/lib/utils";

/**
 * Supabase "Send Email" auth hook: Supabase calls this instead of sending its own plain emails, and we send
 * branded ones through Resend. Configure in Supabase › Authentication › Hooks › Send Email (HTTPS) with
 *   URL:    https://<site>/api/auth/send-email
 *   Secret: the generated "v1,whsec_…" value, stored here as SEND_EMAIL_HOOK_SECRET.
 * Requests that fail signature verification are rejected.
 */
export const dynamic = "force-dynamic";

type Payload = {
  user: { email: string; new_email?: string; user_metadata?: { full_name?: string } };
  email_data: { token: string; token_hash: string; redirect_to: string; email_action_type: string; site_url: string; token_new: string; token_hash_new: string };
};

const LINK_TYPES = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);

/**
 * The button link. It goes straight to our own /auth/callback with the one-time token hash, which the callback
 * checks with Supabase (verifyOtp). Unlike Supabase's default PKCE link, this works whichever browser or device
 * opens the email. The domain and the "next" page come from the redirect address the site asked for.
 */
function verifyLink(tokenHash: string, type: string, redirectTo: string, siteUrl: string) {
  let origin = siteUrl.replace(/\/$/, "");
  let next = type === "recovery" ? "/dashboard/account" : "/dashboard";
  try {
    const r = new URL(redirectTo);
    if (isOwnOrigin(r.origin)) origin = r.origin;
    const n = r.searchParams.get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) next = n;
  } catch {
    // keep the defaults
  }
  if (!isOwnOrigin(origin)) origin = fallbackSite();
  const q = new URLSearchParams({ token_hash: tokenHash, type, next });
  return `${origin}/auth/callback?${q}`;
}

export async function POST(request: NextRequest) {
  const secret = process.env.SEND_EMAIL_HOOK_SECRET?.replace(/^v1,whsec_/, "");
  if (!secret) return NextResponse.json({ error: { http_code: 500, message: "Email hook is not configured." } }, { status: 500 });
  const raw = await request.text();
  let p: Payload;
  try {
    p = new Webhook(secret).verify(raw, Object.fromEntries(request.headers)) as Payload;
  } catch {
    return NextResponse.json({ error: { http_code: 401, message: "Invalid signature." } }, { status: 401 });
  }

  const { user, email_data: d } = p;
  const type = d.email_action_type;
  const name = user.user_metadata?.full_name ?? null;
  const redirectTo = d.redirect_to || d.site_url;
  const sends: Promise<boolean>[] = [];

  if (type === "email_change") {
    // Secure email change sends two links. Despite the names, token_hash_new goes to the CURRENT address
    // and token_hash to the NEW one (Supabase keeps the old names for backward compatibility).
    const newAddress = user.new_email || user.email;
    if (d.token_hash && d.token_hash_new) {
      sends.push(mail(user.email, "email_change_current", name, verifyLink(d.token_hash_new, type, redirectTo, d.site_url)));
      sends.push(mail(newAddress, "email_change", name, verifyLink(d.token_hash, type, redirectTo, d.site_url)));
    } else {
      sends.push(mail(newAddress, "email_change", name, verifyLink(d.token_hash || d.token_hash_new, type, redirectTo, d.site_url)));
    }
  } else if (type === "reauthentication") {
    sends.push(sendMail({ to: user.email, subject: authSubject("reauthentication"), react: createElement(AuthEmail, { kind: "reauthentication", name, url: "", code: d.token }), tag: "auth_reauthentication" }));
  } else if (LINK_TYPES.has(type)) {
    sends.push(mail(user.email, type as AuthKind, name, verifyLink(d.token_hash, type, redirectTo, d.site_url)));
  } else if (type.endsWith("_notification")) {
    sends.push(sendMail({ to: user.email, subject: securityNoticeSubject(type), react: createElement(SecurityNotice, { type, name }), tag: "auth_notice" }));
  } else {
    return NextResponse.json({ error: { http_code: 400, message: `Unsupported email type: ${type}` } }, { status: 400 });
  }

  const results = await Promise.all(sends);
  if (results.some((ok) => !ok)) return NextResponse.json({ error: { http_code: 500, message: "We couldn’t send the email. Please try again." } }, { status: 500 });
  return NextResponse.json({});
}

function mail(to: string, kind: AuthKind, name: string | null, url: string) {
  return sendMail({ to, subject: authSubject(kind), react: createElement(AuthEmail, { kind, name, url }), tag: `auth_${kind}` });
}
