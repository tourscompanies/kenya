import { NextResponse, type NextRequest } from "next/server";
import { createAnonClient } from "@/lib/supabase/public";
import { checkUnsubscribeToken } from "@/lib/email";

/** One-click unsubscribe (RFC 8058): mail apps POST here from the List-Unsubscribe header. */
export async function POST(request: NextRequest) {
  const e = request.nextUrl.searchParams.get("e") ?? "";
  const t = request.nextUrl.searchParams.get("t") ?? "";
  if (!checkUnsubscribeToken(e, t)) return NextResponse.json({ ok: false }, { status: 400 });
  await createAnonClient().rpc("newsletter_unsubscribe", { p_email: e });
  return NextResponse.json({ ok: true });
}
