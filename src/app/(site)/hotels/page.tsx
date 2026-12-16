import type { Metadata } from "next";
import { canonicalAlt } from "@/lib/utils";
import { listHref } from "@/lib/county-slugs";
import { Pagination } from "@/components/dashboard/pagination";
import { PageHero } from "@/components/site/page-hero";
import { HotelCard } from "@/components/site/hotel-card";
import { ListingFilters } from "@/components/site/listing-filters";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { getCounties, HOTEL_SELECT, HOTEL_SELECT_COUNTY } from "@/lib/queries";
import type { Hotel } from "@/lib/types";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { HOTEL_TYPES } from "@/lib/constants";

export const revalidate = 120;

type SP = Promise<Record<string, string | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const county = (await getCounties()).find((c) => c.slug === sp.county)?.name;
  const page = Number(sp.page) > 1 ? ` (Page ${Number(sp.page)})` : "";
  const kind = sp.type ? `${sp.type}s` : "Hotels, Lodges & Camps";
  const stars = sp.stars ? ` (${sp.stars}+ stars)` : "";
  return {
    title: { absolute: !sp.type && !sp.stars && !county ? `Kenya Safari Lodges, Hotels & Camps${page} | Tour Companies in Kenya` : `${kind}${stars} in ${county ? `${county} County, Kenya` : "Kenya"}${page} | Tour Companies in Kenya` },
    description: `Compare ${sp.type ? sp.type.toLowerCase() + "s" : "hotels, safari lodges, tented camps and beach resorts"}${county ? ` in ${county} County` : " across Kenya"}. See nightly rates and contact the property directly, with no booking fees.`,
    alternates: canonicalAlt(listHref("/hotels", { county: sp.county, page: Number(sp.page) > 1 ? sp.page : undefined })),
    robots: sp.q || sp.type || sp.stars || sp.sort ? { index: false, follow: true } : undefined,
  };
}

export default async function HotelsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const counties = await getCounties();
  const PER = 24;
  const page = Math.max(1, Number(sp.page) || 1);
  let q = supabase.from("hotels").select(sp.county ? HOTEL_SELECT_COUNTY : HOTEL_SELECT, { count: "exact" }).eq("status", "published").eq("company.status", "approved");
  if (sp.county) q = q.eq("location.county.slug", sp.county);
  if (sp.type) q = q.eq("hotel_type", sp.type);
  if (sp.stars) q = q.gte("star_rating", Number(sp.stars));
  if (sp.q) q = q.ilike("name", `%${sp.q.replace(/[%_]/g, "")}%`);
  q = sp.sort === "price_asc" ? q.order("price_from", { ascending: true, nullsFirst: false }) : sp.sort === "price_desc" ? q.order("price_from", { ascending: false, nullsFirst: false }) : q.order("featured", { ascending: false }).order("name");
  const { data, count } = await q.range((page - 1) * PER, page * PER - 1);
  const total = count ?? 0;
  const hotels = (data ?? []) as unknown as Hotel[];
  const countyName = counties.find((c) => c.slug === sp.county)?.name;
  return (
    <>
      <JsonLd data={[webPageLd("CollectionPage", listHref("/hotels", { county: sp.county }), `Hotels & lodges${countyName ? ` in ${countyName} County` : " in Kenya"}`), itemListLd(`Hotels & lodges${countyName ? ` in ${countyName} County` : " in Kenya"}`, hotels.filter((h) => !h.is_sample).map((h) => ({ url: `/hotels/${h.slug}`, name: h.name, image: h.cover_url })))]} />
      <PageHero crumb={countyName ? [{ href: "/hotels", label: "Hotels & lodges" }, { label: `${countyName} County` }] : [{ label: "Hotels & lodges" }]} title={`Hotels & lodges${countyName ? ` in ${countyName} County` : " in Kenya"}`} text="Safari lodges, tented camps, beach resorts and city hotels, listed by the businesses that run them." image="https://images.unsplash.com/photo-1691161510065-298039a5b51b?auto=format&fit=crop&w=1600&q=70" />
      <div className="wrap grid section-gap section-space lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-[calc(var(--site-header-height)+16px)] lg:max-h-[calc(100dvh-var(--site-header-height)-32px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pb-2 lg:[scrollbar-width:thin]">
          <ListingFilters
            action="/hotels"
            q={sp.q}
            hidden={{ sort: sp.sort }}
            groups={[
              { name: "county", label: "County", type: "select", value: sp.county, options: [["", "All counties"], ...counties.map((c) => [c.slug, c.name] as [string, string])] },
              { name: "type", label: "Type", value: sp.type, options: [["", "All types"], ...HOTEL_TYPES.map((t) => [t, t] as [string, string])] },
              { name: "stars", label: "Stars", value: sp.stars, options: [["", "Any"], ["3", "3 stars and up"], ["4", "4 stars and up"], ["5", "5 stars"]] },
              { name: "sort", label: "Sort by", type: "select", value: sp.sort, options: [["", "Recommended"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"]] },
            ]}
          />
        </aside>
        <div>
          <p className="mb-5 text-sm text-muted"><strong className="text-ink">{total}</strong> {total === 1 ? "property" : "properties"} found</p>
          {hotels.length ? (
            <div className="grid section-gap md:grid-cols-2 xl:grid-cols-3">{hotels.map((h) => <HotelCard key={h.id} h={h} />)}</div>
          ) : (
            <p className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-muted">No properties match these filters yet.</p>
          )}
          <Pagination total={total} page={page} perPage={PER} basePath={listHref("/hotels", { county: sp.county })} params={{ type: sp.type, stars: sp.stars, q: sp.q, sort: sp.sort }} />
        </div>
      </div>
    </>
  );
}
