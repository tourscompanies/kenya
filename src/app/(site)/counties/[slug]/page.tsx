import { COUNTY_BEST_TIME, DEFAULT_BEST_TIME } from "@/lib/county-best-time";
import Image from "next/image";
import { withCovers } from "@/lib/cover";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FeaturedListings } from "@/components/site/featured-listings";
import { SponsoredTop } from "@/components/site/sponsored-top";
import { PageHero, SectionTitle } from "@/components/site/page-hero";
import { PackageCard } from "@/components/site/package-card";
import { CompanyCard } from "@/components/site/company-card";
import { HotelCard } from "@/components/site/hotel-card";
import { VehicleCard } from "@/components/site/vehicle-card";
import { ExpertCard } from "@/components/site/expert-card";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { getCategories, getCountyStats, HOTEL_SELECT_COUNTY, VEHICLE_SELECT_COUNTY } from "@/lib/queries";
import type { CompanyResult, Expert, Hotel, PackageResult, Vehicle } from "@/lib/types";
import { plural, canonicalAlt } from "@/lib/utils";
import { countyImage } from "@/lib/fallback-images";
import { JsonLd, abs, itemListLd } from "@/lib/schema";
import { getBadges } from "@/lib/badges";

export const revalidate = 120;

const getCounty = cache(async (slug: string) => (await getCountyStats()).find((c) => c.slug === slug));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await getCounty((await params).slug);
  if (!c) return { title: "County not found" };
  return {
    title: `${c.name}, Kenya: Tours, Hotels & Car Hire in ${c.name} County`,
    description: `${plural(c.tours, "tour")} and travel companies in ${c.name} County, Kenya. ${c.description ?? ""}`.trim().slice(0, 155),
    alternates: canonicalAlt(`/counties/${c.slug}`),
  };
}

export default async function CountyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getCounty(slug);
  if (!c) notFound();
  const supabase = await createClient();
  const [pk, co, ho, ve, ex, categories] = await Promise.all([
    supabase.rpc("search_packages_v2", { county: slug, lim: 6 }),
    supabase.rpc("search_companies", { county: slug, lim: 6 }),
    supabase.from("hotels").select(HOTEL_SELECT_COUNTY).eq("status", "published").eq("company.status", "approved").eq("location.county.slug", slug).order("featured", { ascending: false }).limit(6),
    supabase.from("vehicles").select(VEHICLE_SELECT_COUNTY).eq("status", "published").eq("company.status", "approved").eq("location.county.slug", slug).order("featured", { ascending: false }).limit(6),
    supabase.from("experts").select("*, county:counties(name, slug)").eq("county_id", c.id).order("popular", { ascending: false }).order("sort").limit(4),
    getCategories(),
  ]);
  const packages = withCovers(pk.data as PackageResult[] | null);
  const companies = (co.data ?? []) as CompanyResult[];
  const badges = await getBadges(companies.map((c) => c.id));
  const hotels = (ho.data ?? []) as unknown as Hotel[];
  const vehicles = (ve.data ?? []) as unknown as Vehicle[];
  const experts = (ex.data ?? []) as Expert[];
  const nothing = !packages.length && !companies.length && !hotels.length && !vehicles.length && !experts.length;

  return (
    <>
      <JsonLd
        data={[
          {
            "@type": "TouristDestination",
            "@id": `${abs(`/counties/${c.slug}`)}#place`,
            name: `${c.name} County`,
            url: abs(`/counties/${c.slug}`),
            description: c.description ?? `Tours, travel companies, hotels and car hire in ${c.name} County, Kenya.`,
            image: c.image_url ?? undefined,
            containedInPlace: { "@type": "Country", name: "Kenya" },
            ...(c.capital ? { containsPlace: { "@type": "City", name: c.capital } } : {}),
          },
          itemListLd(`Tour companies in ${c.name} County`, companies.filter((x) => !x.is_sample).map((x) => ({ url: `/companies/${x.slug}`, name: x.name, image: x.cover_url }))),
        ]}
      />
      <PageHero crumb={[{ href: "/counties", label: "Counties" }, { label: c.name }]} title={`${c.name} County`} text={c.description ?? `Tours, companies, hotels and car hire in ${c.name} County, Kenya.`} image={c.image_url ?? countyImage(c.slug, 1800)}>
        {(c.flag_url || c.capital) && (
          <div className="mt-4 flex items-center gap-3 text-sm font-semibold">
            {c.flag_url && <Image src={c.flag_url} alt={`${c.name} County flag`} width={60} height={40} className="h-10 w-[60px] rounded-md object-cover shadow ring-2 ring-white/70" />}
            {c.capital && <span>County headquarters: {c.capital}</span>}
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          {[[c.tours, "tour"], [c.companies, "company", "companies"], [c.hotels, "hotel"], [c.vehicles, "vehicle"], [c.experts, "expert"]].map(([n, one, many]) => (
            <span key={one as string} className="rounded-full bg-white/15 px-3.5 py-1.5 font-bold backdrop-blur">{plural(n as number, one as string, many as string | undefined)}</span>
          ))}
        </div>
      </PageHero>
      <div className="wrap space-y-14 py-10">
        {/* Know before you go: quick facts travellers look for first */}
        <section aria-labelledby="facts-title" className="rounded-[24px] bg-white p-5 ring-1 ring-line sm:p-7">
          <h2 id="facts-title" className="text-xl font-extrabold">Know before you go to {c.name}</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {([
              ["County headquarters", c.capital ?? c.name],
              ["Languages", "Swahili and English"],
              ["Currency", "Kenya shilling (KSh)"],
              ["Phone code", "+254"],
              ["Best time to visit", COUNTY_BEST_TIME[c.slug] ?? DEFAULT_BEST_TIME],
              ["Listed here", `${plural(c.tours, "tour")}, ${plural(c.companies, "company", "companies")}`],
            ] as const).map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-[#faf8f5] p-3.5 ring-1 ring-[#efebe4]">
                <dt className="text-xs font-bold uppercase tracking-wider text-muted">{k}</dt>
                <dd className="mt-1 text-sm font-semibold leading-snug text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <SponsoredTop scope="county" slug={slug} where={`in ${c.name}`} />
        <FeaturedListings county={slug} countyName={c.name} />
        {nothing && (
          <div className="rounded-2xl border border-line bg-white p-10 text-center">
            <h2 className="text-xl font-extrabold">Nothing listed in {c.name} yet</h2>
            <p className="mt-1 text-sm text-muted">Run tours or a hotel here? Be the first to list.</p>
            <Link href="/get-listed" className="mt-4 inline-flex h-11 items-center rounded-[9px] bg-brand px-5 text-sm font-bold text-white">List your business</Link>
          </div>
        )}
        {packages.length > 0 && (
          <section>
            <SectionTitle eyebrow="Tours" title={`Tours in ${c.name}`} link={{ href: `/packages/${slug}`, label: "All tours" }} />
            <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3">{packages.map((p) => <PackageCard key={p.id} p={p} />)}</div>
          </section>
        )}
        {companies.length > 0 && (
          <section>
            <SectionTitle eyebrow="Companies" title={`Tour companies in ${c.name}`} link={{ href: `/companies?county=${slug}`, label: "All companies" }} />
            <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3">{companies.map((x) => <CompanyCard key={x.id} c={x} badges={badges.get(x.id)} icon={categories.find((k) => k.slug === x.category_slug)?.icon} />)}</div>
          </section>
        )}
        {hotels.length > 0 && (
          <section>
            <SectionTitle eyebrow="Stay" title={`Hotels & lodges in ${c.name}`} link={{ href: `/hotels/${slug}`, label: "All hotels" }} />
            <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3">{hotels.map((h) => <HotelCard key={h.id} h={h} />)}</div>
          </section>
        )}
        {vehicles.length > 0 && (
          <section>
            <SectionTitle eyebrow="Get around" title={`Car hire in ${c.name}`} link={{ href: `/car-hire/${slug}`, label: "All car hire" }} />
            <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3">{vehicles.map((v) => <VehicleCard key={v.id} v={v} />)}</div>
          </section>
        )}
        {experts.length > 0 && (
          <section>
            <SectionTitle eyebrow="Local knowledge" title={`Travel experts in ${c.name}`} link={{ href: `/experts?county=${slug}`, label: "All experts" }} />
            <div className="phone-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{experts.map((e) => <ExpertCard key={e.id} e={e} />)}</div>
          </section>
        )}
      </div>
    </>
  );
}

/** Built on first visit, then served from cache (refreshed every 2 minutes or when edited). */
export function generateStaticParams() {
  return [];
}
