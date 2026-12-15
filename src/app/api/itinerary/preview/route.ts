import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { myCompany } from "@/lib/preview";
import { buildDoc, isTemplate } from "@/lib/itinerary-pdf/data";
import { renderItinerary } from "@/lib/itinerary-pdf/render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const list = z.array(z.string().max(500)).max(40).default([]);
const body = z.object({
  template: z.string(),
  companyId: z.uuid().optional(),
  pkg: z.object({
    slug: z.string().max(200).default("preview"),
    title: z.string().max(200).default("Your trip title"),
    summary: z.string().max(2000).nullable().default(null),
    description: z.string().max(20000).nullable().default(null),
    destination: z.string().max(200).nullable().default(null),
    travel_style: z.string().max(100).nullable().default(null),
    duration_days: z.coerce.number().int().min(0).max(60).default(1),
    duration_nights: z.coerce.number().int().min(0).max(60).default(0),
    price_from: z.coerce.number().int().min(0).nullable().default(null),
    currency: z.string().max(5).default("KES"),
    group_size_max: z.coerce.number().int().nullable().default(null),
    min_age: z.coerce.number().int().nullable().default(null),
    languages: list,
    highlights: list,
    itinerary: z.array(z.object({ day: z.coerce.number().int(), title: z.string().max(300).default(""), text: z.string().max(4000).default("") })).max(60).default([]),
    inclusions: list,
    exclusions: list,
    good_to_know: list,
    cover_url: z.string().max(1000).nullable().default(null),
    gallery: z.array(z.string().max(1000)).max(20).default([]),
  }),
});

/** Live preview for the package editor: renders the form's current content in the chosen template. Nothing is saved or logged. */
export async function POST(req: NextRequest) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !isTemplate(parsed.data.template)) return NextResponse.json({ error: "Invalid preview" }, { status: 400 });
  const { template, pkg, companyId } = parsed.data;

  // Owners preview with their own company; staff may preview any company's package.
  const own = await myCompany();
  const cid = viewer.permissions.has("companies.view") && companyId ? companyId : own?.id;
  if (!cid) return NextResponse.json({ error: "No company" }, { status: 403 });
  const supabase = await createClient();
  const { data: c } = await supabase.from("companies").select("name, logo_url, phone, email, whatsapp, website, licence_verified").eq("id", cid).maybeSingle();
  if (!c) return NextResponse.json({ error: "No company" }, { status: 403 });

  // Only pictures from our own storage or site are fetched for the preview.
  const host = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host : "";
  const safe = (u: string | null) => (u && (u.startsWith("/") || (host && new URL(u, "https://x").host === host)) ? u : null);
  const doc = await buildDoc({ ...pkg, cover_url: safe(pkg.cover_url), gallery: pkg.gallery.map(safe).filter((x): x is string => !!x), is_sample: false }, c, null);
  const pdf = await renderItinerary(doc, template);
  return new NextResponse(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="itinerary-preview.pdf"', "Cache-Control": "private, no-store" } });
}
