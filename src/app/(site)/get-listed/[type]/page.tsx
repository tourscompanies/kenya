import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { LISTING_TYPES } from "@/lib/get-listed";
import { HOTEL_TYPES } from "@/lib/constants";
import { ListingWizard } from "./wizard";

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }): Promise<Metadata> {
  const { type } = await params;
  const t = LISTING_TYPES.find((x) => x.slug === type);
  return { title: `List your ${t?.short ?? "business"} for free`, description: "Add your tourism business to the Kenya directory so travellers can find your services and contact you directly.", robots: { index: false } };
}

export default async function ListPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const t = LISTING_TYPES.find((x) => x.slug === type);
  if (!t) notFound();
  const supabase = await createClient();
  const [counties, locations, v, categories] = await Promise.all([
    supabase.from("counties").select("slug, name, id").order("name"),
    supabase.from("locations").select("id, name, kind, county_id").order("name"),
    getViewer(),
    supabase.from("categories").select("slug, name").order("sort"),
  ]);
  return (
    <ListingWizard
      type={t}
      categories={categories.data ?? []}
      counties={(counties.data ?? []) as { slug: string; name: string; id: number }[]}
      locations={(locations.data ?? []) as { id: number; name: string; kind: string; county_id: number | null }[]}
      hotelTypes={HOTEL_TYPES}
      signedIn={!!v}
      ownsCompany={v?.company ? { name: v.company.name } : null}
      defaultEmail={v?.email ?? ""}
    />
  );
}
