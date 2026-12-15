import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { buildDoc, isTemplate } from "@/lib/itinerary-pdf/data";
import { pdfFileName, renderItinerary } from "@/lib/itinerary-pdf/render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PKG = "slug, title, summary, description, destination, travel_style, duration_days, duration_nights, price_from, currency, group_size_max, min_age, languages, highlights, itinerary, inclusions, exclusions, good_to_know, cover_url, gallery, is_sample, itinerary_template";
const CO = "id, name, logo_url, phone, email, whatsapp, website, licence_verified, owner_id";

/**
 * Download a package's itinerary as a PDF. Signed-in users only; every download is logged.
 * The company that owns the package, and staff, may pass ?template= to try another design without logging.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const viewer = await getViewer();
  if (!viewer) {
    const back = `/packages/${encodeURIComponent(slug)}?download=1#itinerary`;
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(back)}`, req.url));
  }
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("packages")
    .select(`id, company_id, status, ${PKG}, company:companies!inner(${CO}, status)`)
    .eq("slug", slug)
    .maybeSingle();
  const company = p?.company as unknown as ({ id: string; status: string; owner_id: string | null } & Parameters<typeof buildDoc>[1]) | undefined;
  const isOwner = !!company && (company.owner_id === viewer.id || viewer.permissions.has("companies.view"));
  if (!p || !company || ((p.status !== "published" || company.status !== "approved") && !isOwner)) {
    return NextResponse.json({ error: "Itinerary not found" }, { status: 404 });
  }
  if (!Array.isArray(p.itinerary) || p.itinerary.length === 0) {
    return NextResponse.json({ error: "This trip has no day-by-day plan yet" }, { status: 404 });
  }

  const asked = req.nextUrl.searchParams.get("template");
  const template = isOwner && isTemplate(asked) ? asked : isTemplate(p.itinerary_template) ? p.itinerary_template : "safari";
  const preview = isOwner && req.nextUrl.searchParams.has("preview");

  const doc = await buildDoc(p, company, preview ? null : viewer.fullName || null);
  const pdf = await renderItinerary(doc, template);

  if (!preview && p.status === "published") {
    // Logged with the user's own session; row-level security checks the package and company match.
    await supabase.from("itinerary_downloads").insert({ package_id: p.id, company_id: p.company_id, user_id: viewer.id, template });
  }

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${preview ? "inline" : "attachment"}; filename="${pdfFileName(p.slug)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
