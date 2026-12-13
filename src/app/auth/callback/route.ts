import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { requestOrigin } from "@/lib/site-origin";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? (code ? request.cookies.get("tck_oauth_next")?.value : undefined) ?? "/dashboard";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.includes("\\") && !/[\u0000-\u001f\u007f]/.test(nextParam) ? nextParam : "/dashboard";
  const supabase = await createClient();
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  // Stay on the domain the link was opened on, so the new session cookie is the one the browser uses
  const response = NextResponse.redirect(new URL(ok ? next : "/login?error=link", await requestOrigin()));
  response.cookies.set("tck_oauth_next", "", { path: "/auth/callback", maxAge: 0 });
  return response;
}
