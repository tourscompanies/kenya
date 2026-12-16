"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import tours from "@/data/viator-kenya.json";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { audit, requirePerm } from "@/lib/viewer";

type Tour = (typeof tours)[number];

/** Adds or refreshes the Viator partner tours bundled with the site. Admin only (the database also checks). */
export async function importPartnerTours() {
  await requirePerm("content.manage");
  const supabase = await createClient();
  const { data: company } = await supabase.from("companies").select("id").eq("slug", "viator-kenya-tours").maybeSingle();
  if (!company) redirect("/admin/partner-tours?msg=" + encodeURIComponent("The Viator Kenya Tours listing is missing."));

  const all = tours as Tour[];
  // Existing tours keep their web address; new ones get a free slug.
  const { data: existing } = await supabase.from("packages").select("external_code, slug").eq("external_source", "viator");
  const known = new Map((existing ?? []).map((r) => [r.external_code as string, r.slug as string]));
  const { data: taken } = await supabase.from("packages").select("slug").in("slug", all.map((t) => t.slug));
  const used = new Set((taken ?? []).map((r) => r.slug as string));

  const rows = all.map((t) => {
    const slug = known.get(t.code) ?? (used.has(t.slug) ? `${t.slug}-${t.code.toLowerCase()}` : t.slug);
    return {
      company_id: company!.id, slug, title: t.title, summary: t.summary, description: t.description, destination: t.destination,
      location_id: t.location_id, travel_style: t.travel_style, duration_days: t.duration_days, duration_nights: t.duration_nights,
      price_from: t.price_from, currency: t.currency, highlights: t.highlights, inclusions: t.inclusions, exclusions: t.exclusions,
      good_to_know: t.good_to_know, faqs: t.faqs, cover_url: t.cover_url, gallery: t.gallery, trip_type: t.trip_type,
      booking_url: t.booking_url, external_source: "viator", external_code: t.code, external_rating: t.rating, external_reviews: t.reviews,
      languages: ["English"], status: "published",
    };
  });

  let saved = 0; let failed = 0;
  for (let i = 0; i < rows.length; i += 40) {
    const { error, count } = await supabase.from("packages").upsert(rows.slice(i, i + 40), { onConflict: "external_source,external_code", count: "exact" });
    if (error) { failed += Math.min(40, rows.length - i); console.error("partner tour import", error.message); } else saved += count ?? 0;
  }
  await audit("partner_tours.import", "packages", null, { saved, failed });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/packages", "layout");
  revalidatePath("/admin/partner-tours");
  redirect("/admin/partner-tours?msg=" + encodeURIComponent(failed ? `Saved ${saved} tours. ${failed} could not be saved.` : `Saved ${saved} Viator tours.`));
}

/** Hides (or shows again) every Viator tour at once. */
export async function setPartnerToursPublished(fd: FormData) {
  await requirePerm("content.manage");
  const status = fd.get("status") === "published" ? "published" : "draft";
  const supabase = await createClient();
  await supabase.from("packages").update({ status }).eq("external_source", "viator");
  await audit("partner_tours.status", "packages", null, { status });
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/packages", "layout");
  redirect("/admin/partner-tours?msg=" + encodeURIComponent(status === "published" ? "Viator tours are live." : "Viator tours are hidden."));
}
