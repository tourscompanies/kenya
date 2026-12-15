import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { siteUrl } from "@/lib/utils";
import { isLayout, LAYOUTS, toView } from "@/lib/itinerary-html/data";
import { coverSrc } from "@/lib/cover";
import { PrintPages } from "@/components/itinerary/print-pages";
import { ItineraryDocument } from "@/components/itinerary/itinerary-document";
import { ItineraryToolbar } from "@/components/itinerary/itinerary-toolbar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Trip itinerary", robots: { index: false, follow: false } };

const PKG = "id, company_id, status, slug, title, summary, description, destination, travel_style, duration_days, duration_nights, price_from, currency, group_size_max, min_age, highlights, itinerary, inclusions, exclusions, good_to_know, cover_url, gallery, is_sample, itinerary_template, itinerary_primary, itinerary_accent, itinerary_images, itinerary_route, itinerary_map";
const CO = "id, name, logo_url, phone, email, whatsapp, website, licence_verified, owner_id, status";

/**
 * A package's itinerary in the company's chosen design, ready to print or save as PDF.
 * Signed-in travellers only; each view is logged as a download for the admin report.
 * The owning company and staff can try other designs with ?t=… (not logged).
 */
export default async function ItineraryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> }) {
  const { slug } = await params;
  const { t } = await searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/itinerary/${slug}`)}`);

  const supabase = await createClient();
  const { data: p } = await supabase.from("packages").select(`${PKG}, company:companies!inner(${CO})`).eq("slug", slug).maybeSingle();
  const company = p?.company as unknown as ({ id: string; owner_id: string | null; status: string } & Parameters<typeof toView>[1]) | undefined;
  if (!p || !company) notFound();
  const owner = company.owner_id === viewer.id || viewer.permissions.has("companies.view");
  if ((p.status !== "published" || company.status !== "approved") && !owner) notFound();
  if (!Array.isArray(p.itinerary) || p.itinerary.length === 0) notFound();

  const layout = owner && isLayout(t) ? t : isLayout(p.itinerary_template) ? p.itinerary_template : "safari";
  const trying = owner && isLayout(t);

  if (!owner && p.status === "published") {
    // One row per person per trip every 30 minutes, so refreshing doesn't inflate the count.
    const since = new Date(Date.now() - 30 * 60_000).toISOString();
    const { count } = await supabase.from("itinerary_downloads").select("id", { count: "exact", head: true }).eq("package_id", p.id).eq("user_id", viewer.id).gte("created_at", since);
    if (!count) await supabase.from("itinerary_downloads").insert({ package_id: p.id, company_id: p.company_id, user_id: viewer.id, template: layout });
  }

  const v = toView({ ...p, cover_url: coverSrc(p.id, p.cover_url) }, company, { preparedFor: owner ? null : viewer.fullName || null, siteUrl: siteUrl() });
  const name = LAYOUTS.find((l) => l.id === layout)?.name ?? "";
  return (
    <div className="min-h-screen bg-sand print:bg-white">
      <ItineraryToolbar back={`/packages/${p.slug}`} layoutName={name} note={trying ? `Trying the ${name} design (not saved)` : undefined} />
      <div className="sm:py-8 print:py-0">
        <ItineraryDocument v={v} layout={layout} print />
      <PrintPages />
      </div>
      <p className="pb-10 text-center text-sm text-muted print:hidden">Tip: in the print window choose “Save as PDF”, and turn on “Background graphics” for full colour.</p>
    </div>
  );
}
