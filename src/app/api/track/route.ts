import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const EVENTS = ["company_view", "package_view", "hotel_view", "vehicle_view", "whatsapp_click", "phone_click", "website_click", "email_click"] as const;
const body = z.object({
  event: z.enum(EVENTS),
  company: z.uuid().optional(),
  package: z.uuid().optional(),
  hotel: z.uuid().optional(),
  vehicle: z.uuid().optional(),
  ref: z.string().max(300).optional(),
});
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|lighthouse|headless|curl|wget|python|monitor/i;

/** First-party, cookie-less counting. The visitor id is a one-way hash that changes daily, so no one can be followed across days. */
export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOTS.test(ua)) return new NextResponse(null, { status: 204 });
  let parsed;
  try {
    parsed = body.safeParse(JSON.parse(await req.text()));
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  if (!parsed.success) return new NextResponse(null, { status: 204 });
  const d = parsed.data;
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "0";
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHash("sha256").update(`${process.env.TRACK_SALT ?? "tck"}|${day}|${ip}|${ua}`).digest("hex").slice(0, 32);
  let refHost: string | null = null;
  try {
    refHost = d.ref ? new URL(d.ref).host || null : null;
  } catch {}
  const supabase = await createClient();
  await supabase.rpc("track_event", { p_event: d.event, p_visitor: visitor, p_company: d.company ?? null, p_package: d.package ?? null, p_hotel: d.hotel ?? null, p_vehicle: d.vehicle ?? null, p_referrer: refHost });
  return new NextResponse(null, { status: 204 });
}
