import Form from "next/form";
import { SponsoredTop } from "@/components/site/sponsored-top";
import { FeaturedListings } from "@/components/site/featured-listings";
import { locationGroups } from "@/lib/locations";
import type { Metadata } from "next";
import Link from "next/link";
import { LayoutGrid, Map as MapIcon, Search, SearchX } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { FilterPanel } from "@/components/site/filter-panel";
import { Input } from "@/components/ui/input";
import { CompanyCard } from "@/components/site/company-card";
import { DirectoryMap } from "@/components/site/map";
import { NearMeButton } from "@/components/site/near-me";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { getCategories, getLocations } from "@/lib/queries";
import type { CompanyResult } from "@/lib/types";
import { cn, canonicalAlt, categoryHref } from "@/lib/utils";
import { PageLinks } from "@/components/site/page-links";
import { PageHero } from "@/components/site/page-hero";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { Suspense } from "react";
import { getBadges } from "@/lib/badges";

export const revalidate = 120;

type SP = Promise<Record<string, string | undefined>>;
const PER_PAGE = 12;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const [cats, locs] = await Promise.all([getCategories(), getLocations()]);
  const cat = cats.find((c) => c.slug === sp.cat)?.name;
  const loc = locs.find((l) => l.slug === sp.loc)?.name;
  const title = `${cat ?? "Tour Companies"} in ${loc ?? "Kenya"}`;
  return {
    // The plain list would repeat the site name ("Tour Companies in Kenya | Tour Companies in Kenya")
    title: cat || loc ? title : { absolute: "All Tour Companies in Kenya: Safari Operators, Travel Agencies & More" },
    description: `Compare ${(cat ?? "tour companies, safari operators and travel agencies").toLowerCase()} in ${loc ?? "Kenya"}. View profiles, packages and send enquiries directly.`,
    // A category on its own has a dedicated page (/safari-operators-in-kenya): that page is the canonical one
    alternates: canonicalAlt(cat && !sp.loc && !sp.page ? categoryHref(sp.cat!) : `/companies${sp.cat || sp.loc || Number(sp.page) > 1 ? `?${new URLSearchParams(Object.entries({ cat: sp.cat, loc: sp.loc, page: Number(sp.page) > 1 ? sp.page : undefined }).filter(([, v]) => v) as [string, string][])}` : ""}`),
    robots: sp.q || sp.lat || sp.lng || sp.sort || sp.loc || (sp.cat && !cat) ? { index: false, follow: true } : undefined,
  };
}

export default async function CompaniesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const view = sp.view === "map" ? "map" : "grid";
  const perPage = view === "map" ? 100 : PER_PAGE;
  const supabase = await createClient();
  const [categories, locations, res] = await Promise.all([
    getCategories(),
    getLocations(),
    supabase.rpc("search_companies", {
      q: sp.q || null,
      cat: sp.cat || null,
      loc: sp.loc || null,
      county: sp.county || null,
      near_lat: sp.lat ? Number(sp.lat) : null,
      near_lng: sp.lng ? Number(sp.lng) : null,
      radius_km: sp.lat ? Number(sp.radius) || 100 : null,
      lim: perPage,
      off: (page - 1) * perPage,
    }),
  ]);
  const companies = (res.data ?? []) as CompanyResult[];
  const badges = await getBadges(companies.map((c) => c.id));
  const total = companies[0]?.total ?? 0;
  const pages = Math.ceil(total / perPage);
  const catName = categories.find((c) => c.slug === sp.cat)?.name;
  const locName = locations.find((l) => l.slug === sp.loc)?.name;

  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...over })) if (v) p.set(k, v);
    return `/companies${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <JsonLd data={[webPageLd("CollectionPage", `/companies`, `${catName ?? "Tour companies"} in ${locName ?? "Kenya"}`), itemListLd(`${catName ?? "Tour companies"} in ${locName ?? "Kenya"}`, companies.filter((c) => !c.is_sample).map((c) => ({ url: `/companies/${c.slug}`, name: c.name, image: c.cover_url })))]} />
      <PageHero crumb={[{ label: "Tour companies" }]} title={`${catName ?? "Tour companies"} in ${locName ?? "Kenya"}`} text="Find travel specialists by location, service and the type of trip you want to take." />

      <div className="wrap grid section-gap section-space lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-[calc(var(--site-header-height)+16px)] lg:max-h-[calc(100dvh-var(--site-header-height)-32px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pb-2 lg:[scrollbar-width:thin]">
          <FilterPanel active={[sp.q, sp.cat, sp.loc, sp.lat].filter(Boolean).length}>
          <Form action="/companies" className="space-y-5 rounded-[22px] bg-white p-5 shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3]">
            {sp.view && <input type="hidden" name="view" value={sp.view} />}
            <div className="relative">
              <Search className="absolute left-3 top-3.5 size-4 text-muted" />
              <Input name="q" defaultValue={sp.q} placeholder="Search companies" className="pl-9" aria-label="Search companies" />
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-extrabold">Category</legend>
              <div className="space-y-0.5 text-sm">
                <Radio name="cat" value="" label="All categories" checked={!sp.cat} />
                {categories.map((c) => (
                  <Radio key={c.slug} name="cat" value={c.slug} label={c.name} checked={sp.cat === c.slug} />
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-extrabold">Location</legend>
              <select name="loc" defaultValue={sp.loc ?? ""} className="h-10 w-full rounded-lg border border-input bg-white px-2 text-sm" aria-label="Location">
                <option value="">All of Kenya</option>
                {locationGroups(locations).map((g) => (
                  <optgroup key={g.label} label={g.label}>{g.options.map((o) => <option key={o.slug} value={o.slug}>{o.label}</option>)}</optgroup>
                ))}
              </select>
            </fieldset>
            <Button type="submit" className="w-full">Apply filters</Button>
            {/* Reads the address bar, so it waits for the browser; the rest of the page stays pre-rendered */}
            <Suspense fallback={null}><NearMeButton /></Suspense>
            {(sp.q || sp.cat || sp.loc || sp.lat) && (
              <Link href="/companies" className="block text-center text-xs font-bold text-brand hover:underline">Clear all filters</Link>
            )}
          </Form>
          </FilterPanel>
        </aside>

        <div>
          {sp.cat && catName && !sp.q && (!sp.page || sp.page === "1") && <div className="mb-6"><FeaturedListings category={sp.cat} categoryName={catName} hideEmpty /></div>}
          {sp.cat && catName && !sp.q && (!sp.page || sp.page === "1") && <div className="mb-6"><SponsoredTop scope="category" slug={sp.cat} where={`in ${catName}`} /></div>}
          {sp.county && !sp.cat && !sp.q && (!sp.page || sp.page === "1") && <div className="mb-6"><SponsoredTop scope="county" slug={sp.county} where="in this county" /></div>}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              <strong className="text-ink">{total}</strong> {total === 1 ? "company" : "companies"} found
              {sp.q && <> for “{sp.q}”</>}
              {sp.lat && <> within {sp.radius ?? 100} km of you</>}
            </p>
            <div className="flex rounded-lg border border-line bg-white p-1" role="group" aria-label="View">
              <Link href={href({ view: undefined, page: undefined })} aria-current={view === "grid"} className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold", view === "grid" ? "bg-brand text-white" : "text-muted")}>
                <LayoutGrid className="size-4" /> List
              </Link>
              <Link href={href({ view: "map", page: undefined })} aria-current={view === "map"} className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold", view === "map" ? "bg-brand text-white" : "text-muted")}>
                <MapIcon className="size-4" /> Map
              </Link>
            </div>
          </div>

          {companies.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-10 text-center">
              <SearchX className="mx-auto mb-3 size-8 text-muted" />
              <h2 className="text-xl font-extrabold">No matching companies</h2>
              <p className="mt-1 text-sm text-muted">Try another location or category, or clear the search.</p>
              <Button asChild variant="outline" className="mt-4">
                <Link href="/companies">Clear filters</Link>
              </Button>
            </div>
          ) : view === "map" ? (
            <div className="overflow-hidden rounded-2xl border border-line bg-white p-2">
              <DirectoryMap
                points={companies
                  .filter((c) => c.lat != null && c.lng != null)
                  .map((c) => ({ id: c.id, lat: c.lat!, lng: c.lng!, title: c.name, subtitle: `${c.category ?? ""} · ${c.location ?? ""}`, href: `/companies/${c.slug}` }))}
              />
            </div>
          ) : (
            <>
              <div className="grid section-gap sm:grid-cols-2 xl:grid-cols-3">
                {companies.map((c) => (
                  <CompanyCard key={c.id} c={c} badges={badges.get(c.id)} icon={categories.find((x) => x.slug === c.category_slug)?.icon} />
                ))}
              </div>
            </>
          )}
          <PageLinks page={page} pages={pages} href={href} />
          {companies.some((c) => c.is_sample) && <p className="mt-4 text-xs text-[#6d796e]">Listings marked “Sample” are fictional examples, not licensed or verified businesses.</p>}
        </div>
      </div>
    </>
  );
}

function Radio({ name, value, label, checked }: { name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 transition hover:bg-[#f2f5f0] has-[:checked]:bg-brand-mint has-[:checked]:font-semibold has-[:checked]:text-brand">
      <input type="radio" name={name} value={value} defaultChecked={checked} className="size-4 accent-[#0d9482]" />
      {label}
    </label>
  );
}
