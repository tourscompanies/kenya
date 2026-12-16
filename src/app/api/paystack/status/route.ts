import { NextResponse } from "next/server";
import { paystackKeyStatus } from "@/lib/paystack-key";

export const dynamic = "force-dynamic";
/** Is online payment set up on this server? Never returns the key itself. */
export function GET() {
  return NextResponse.json(paystackKeyStatus(), { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
