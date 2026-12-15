import { PageLinks } from "@/components/site/page-links";
import type { Metadata } from "next";
import { canonicalAlt } from "@/lib/utils";
import { listHref } from "@/lib/county-slugs";
import { PageHero } from "@/components/site/page-hero";
import Link from "next/link";
import { VehicleCard } from "@/components/site/vehicle-card";
import { CompanyCard } from "@/components/site/company-card";
import { ListingFilters } from "@/components/site/listing-filters";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { getCounties, VEHICLE_SELECT, VEHICLE_SELECT_COUNTY } from "@/lib/queries";
import type { CompanyResult, Vehicle } from "@/lib/types";
import { VEHICLE_TYPES } from "@/lib/constants";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { getBadges } from "@/lib/badges";

const PER = 12;
export const revalidate = 120;

type SP = Promise<Record<string, string | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const county = (await getCounties()).find((c) => c.slug === sp.county)?.name;
  const drive = sp.drive === "self" ? "Self-Drive " : sp.drive === "driver" ? "Chauffeur-Driven " : "";
  const kind = sp.type ? `${sp.type} Hire` : "Car Hire & Safari Vehicles";
  return {
    title: { absolute: `${drive}${kind} in ${county ? `${county} County, Kenya` : "Kenya"}${Number(sp.page) > 1 ? ` (Page ${Number(sp.page)})` : ""} | Tour Companies in Kenya` },
    description: `Hire ${sp.type ? sp.type.toLowerCase() + "s" : "safari Land Cruisers, vans and self-drive cars"}${county ? ` in ${county} County` : " in Kenya"}, with or without a driver. Compare daily rates and car hire companies, then enquire directly.`,
    alternates: canonicalAlt(listHref("/car-hire", { county: sp.county, page: Number(sp.page) > 1 ? sp.page : undefined })),
    robots: sp.q || sp.type || sp.drive || sp.sort ? { index: false, follow: true } : undefined,
  };
}

export default async function CarHirePage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const counties = await getCounties();
  let q = supabase.from("vehicles").select(sp.county ? VEHICLE_SELECT_COUNTY : VEHICLE_SELECT, { count: "exact" }).eq("status", "published").eq("company.status", "approved");
  if (sp.county) q = q.eq("location.county.slug", sp.county);
  if (sp.type) q = q.eq("vehicle_type", sp.type);
  if (sp.drive === "driver") q = q.eq("with_driver", true);
  if (sp.drive === "self") q = q.eq("self_drive", true);
  if (sp.q) q = q.ilike("name", `%${sp.q.replace(/[%_]/g, "")}%`);
  q = sp.sort === "price_asc" ? q.order("daily_rate", { ascending: true, nullsFirst: false }) : sp.sort === "seats" ? q.order("seats", { ascending: false, nullsFirst: false }) : q.order("featured", { ascending: false }).order("created_at", { ascending: false });
  const [{ data, count }, firmsRes] = await Promise.all([
    q.order("id").range((page - 1) * PER, page * PER - 1),
    supabase.rpc("search_companies", { cat: "car-hire-transfers", county: sp.county || null, q: sp.q || null, lim: 24 }),
  ]);
  const firms = (firmsRes.data ?? []) as CompanyResult[];
  const badges = await getBadges(firms.map((c) => c.id));
  const firmTotal = firms[0]?.total ?? 0;
  const total = count ?? 0;
  const vehicles = (data ?? []) as unknown as Vehicle[];
  const countyName = counties.find((c) => c.slug === sp.county)?.name;
  return (
    <>
      <JsonLd data={[webPageLd("CollectionPage", listHref("/car-hire", { county: sp.county }), `Car hire${countyName ? ` in ${countyName} County` : " in Kenya"}`), itemListLd(`Car hire${countyName ? ` in ${countyName} County` : " in Kenya"}`, vehicles.filter((v) => !v.is_sample).map((v) => ({ url: `/car-hire/${v.slug}`, name: v.name, image: v.cover_url })))]} />
      <PageHero crumb={countyName ? [{ href: "/car-hire", label: "Car hire" }, { label: `${countyName} County` }] : [{ label: "Car hire" }]} title={`Car hire${countyName ? ` in ${countyName} County` : " in Kenya"}`} text="Safari Land Cruisers with pop-up roofs, vans for groups and self-drive cars for the city." image="https://images.unsplash.com/photo-1791718499505-de8dadeff884?auto=format&fit=crop&w=1600&q=70" />
      <div className="wrap grid section-gap section-space lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-[calc(var(--site-header-height)+16px)] lg:max-h-[calc(100dvh-var(--site-header-height)-32px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pb-2 lg:[scrollbar-width:thin]">
          <ListingFilters
            action="/car-hire"
            q={sp.q}
            groups={[
              { name: "county", label: "County", type: "select", value: sp.county, options: [["", "All counties"], ...counties.map((c) => [c.slug, c.name] as [string, string])] },
              { name: "type", label: "Vehicle type", value: sp.type, options: [["", "All vehicles"], ...VEHICLE_TYPES.map((t) => [t, t] as [string, string])] },
              { name: "drive", label: "Driving", value: sp.drive, options: [["", "Either"], ["driver", "With a driver"], ["self", "Self-drive"]] },
              { name: "sort", label: "Sort by", type: "select", value: sp.sort, options: [["", "Recommended"], ["price_asc", "Lowest daily rate"], ["seats", "Most seats"]] },
            ]}
          />
        </aside>
        <div>
          <p className="mb-5 text-sm text-muted"><strong className="text-ink">{total}</strong> {total === 1 ? "vehicle" : "vehicles"} found</p>
          {vehicles.length ? (
            <div className="grid section-gap md:grid-cols-2 xl:grid-cols-3">{vehicles.map((v) => <VehicleCard key={v.id} v={v} />)}</div>
          ) : (
            <p className="rounded-2xl border border-line bg-white p-6 text-center text-sm text-muted">No individual vehicles listed{countyName ? ` in ${countyName}` : ""} yet. Contact the car hire companies below for what they have available.</p>
          )}
          <PageLinks page={page} pages={Math.ceil(total / PER)} href={({ page }) => listHref("/car-hire", { county: sp.county, q: sp.q, type: sp.type, drive: sp.drive, sort: sp.sort, page })} />
          {firms.length > 0 && (
            <section className="mt-10">
              <div className="mb-4 flex items-end justify-between gap-3">
                <h2 className="text-2xl font-extrabold">Car hire &amp; transfer companies{countyName ? ` in ${countyName}` : ""}</h2>
                <Link href={`/companies?cat=car-hire-transfers${sp.county ? `&county=${sp.county}` : ""}`} className="tap whitespace-nowrap text-sm font-bold text-brand hover:underline">All {firmTotal} →</Link>
              </div>
              <div className="grid section-gap md:grid-cols-2 xl:grid-cols-3">{firms.map((c) => <CompanyCard key={c.id} c={c} badges={badges.get(c.id)} icon="car" />)}</div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
