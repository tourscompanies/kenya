import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { RecentlyViewed } from "@/components/site/recently-viewed";
import { formatKes } from "@/lib/utils";
import type { Metadata } from "next";
import { withCovers } from "@/lib/cover";
import { canonicalAlt } from "@/lib/utils";
import { listHref } from "@/lib/county-slugs";
import { CleanGetForm } from "@/components/site/clean-get-form";
import Link from "next/link";
import { TRAVEL_STYLES } from "@/lib/constants";
import { SearchX, Plus, Compass } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { FilterPanel } from "@/components/site/filter-panel";
import { Input } from "@/components/ui/input";
import { PackageCard } from "@/components/site/package-card";
import { AutoSubmitSelect } from "@/components/site/auto-submit-select";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { getCounties, getLocations } from "@/lib/queries";
import type { PackageResult } from "@/lib/types";
import { PageLinks } from "@/components/site/page-links";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { PageHero } from "@/components/site/page-hero";

export const revalidate = 120;

type SP = Promise<Record<string, string | undefined>>;
const PER_PAGE = 12;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const [locations, counties] = await Promise.all([getLocations(), getCounties()]);
  const loc = locations.find((l) => l.slug === sp.loc)?.name;
  const county = counties.find((c) => c.slug === sp.county)?.name;
  const where = loc ? `${loc}${county ? `, ${county} County` : ""}` : county ? `${county} County, Kenya` : "Kenya";
  const page = Number(sp.page) > 1 ? ` (Page ${Number(sp.page)})` : "";
  return {
    title: { absolute: !sp.style && !loc && !county ? `Kenya Safari Packages & Tours: Compare Prices${page} | Tour Companies in Kenya` : `${sp.style ? `${sp.style} Tours &` : "Safari, Tour & Holiday"} Packages in ${where}${page} | Tour Companies in Kenya` },
    description: `Compare ${sp.style ? sp.style.toLowerCase() + " " : "safari, beach and adventure "}packages${county || loc ? ` in ${loc ?? county}` : " across Kenya"} from Kenyan tour companies. Check safari prices, inclusions and departure dates, then enquire directly.`,
    alternates: canonicalAlt(listHref("/packages", { county: sp.county, loc: sp.loc, style: sp.style, page: Number(sp.page) > 1 ? sp.page : undefined })),
    robots: sp.q || sp.loc || sp.style || sp.sort || sp.max_price || sp.max_days ? { index: false, follow: true } : undefined,
  };
}

const durations = [
  ["", "Any length"],
  ["1", "Day trips"],
  ["3", "Up to 3 days"],
  ["7", "Up to a week"],
  ["14", "Up to 2 weeks"],
];
const prices = [
  ["", "Any price"],
  ["15000", "Under KSh 15,000"],
  ["30000", "Under KSh 30,000"],
  ["60000", "Under KSh 60,000"],
  ["120000", "Under KSh 120,000"],
];

export default async function PackagesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  const plain = !sp.q && !sp.loc && !sp.county && !sp.style && !sp.max_days && !sp.max_price && page === 1;
  const [locations, counties, styles, res, placesRes] = await Promise.all([
    getLocations(),
    getCounties(),
    supabase.rpc("package_styles"),
    supabase.rpc("search_packages_v2", {
      q: sp.q || null,
      loc: sp.loc || null,
      county: sp.county || null,
      style: sp.style || null,
      max_days: sp.max_days ? Number(sp.max_days) : null,
      max_price: sp.max_price ? Number(sp.max_price) : null,
      sort: sp.sort || "recommended",
      lim: PER_PAGE,
      off: (page - 1) * PER_PAGE,
    }),
    plain ? supabase.rpc("top_places", { lim: 8 }) : Promise.resolve({ data: [] }),
  ]);
  const places = (placesRes.data ?? []) as { slug: string; name: string; tours: number; from_kes: number; cover_url: string | null }[];
  const packages = withCovers(res.data as PackageResult[] | null);
  const total = packages[0]?.total ?? 0;
  const styleCounts = new Map(((styles.data ?? []) as { travel_style: string; n: number }[]).map(s => [s.travel_style, s.n]));
  const allStyles = [...new Set([...TRAVEL_STYLES, ...styleCounts.keys()])];
  const pages = Math.ceil(total / PER_PAGE);
  const countyName = counties.find((c) => c.slug === sp.county)?.name;
  const locName = locations.find((l) => l.slug === sp.loc)?.name ?? (countyName ? `${countyName} County` : undefined);
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...over })) if (v) p.set(k, v);
    return listHref("/packages", Object.fromEntries(p));
  };

  return (
    <>
      <JsonLd data={[webPageLd("CollectionPage", listHref("/packages", { county: sp.county }), `Travel packages ${locName ? `in ${locName}` : "in Kenya"}`), itemListLd(`Travel packages ${locName ? `in ${locName}` : "in Kenya"}`, packages.filter((p) => !p.is_sample).map((p) => ({ url: `/packages/${p.slug}`, name: p.title, image: p.cover_url })))]} />
      <PageHero crumb={countyName ? [{ href: "/packages", label: "Travel packages" }, { label: `${countyName} County` }] : [{ label: "Travel packages" }]} title={`Travel packages ${locName ? `in ${locName}` : "in Kenya"}`} text="Browse itineraries from different tour companies and travel agencies. Compare destinations, prices and inclusions before making an enquiry." />
      <div className="wrap mt-4 flex items-center justify-between gap-3 rounded-2xl border border-brand/15 bg-brand-mint px-4 py-3 sm:px-5"><div className="min-w-0"><p className="font-extrabold">Need help shaping your trip?</p><p className="hidden text-sm text-muted sm:block">Share your dates, interests and budget to get help finding a suitable tour company.</p></div><Link href="/plan-safari" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-[#0b7b6c]">Plan a safari <span aria-hidden>→</span></Link></div>

      {places.length > 0 && (
        <section className="wrap mt-8" aria-labelledby="places-title">
          <h2 id="places-title" className="mb-3 text-xl font-extrabold tracking-tight text-ink">Top places to visit</h2>
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
            {places.map((x) => (
              <Link key={x.slug} href={href({ loc: x.slug, page: undefined })} className="group relative isolate flex h-[180px] w-[200px] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-[22px] p-4 text-white">
                {x.cover_url ? <Image src={x.cover_url} unoptimized={isPrebuiltImage(x.cover_url)} alt={x.name} fill sizes="200px" className="-z-20 object-cover transition duration-700 group-hover:scale-105" /> : <span className="absolute inset-0 -z-20 bg-brand-800" />}
                <span className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_30%,#061d0fe0_100%)]" />
                <strong className="text-lg font-extrabold leading-tight">{x.name}</strong>
                <span className="text-xs text-white/85">{x.tours} tours · from {formatKes(x.from_kes)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <RecentlyViewed className="wrap mt-8" />

      <div className="wrap grid section-gap section-space lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-[calc(var(--site-header-height)+16px)] lg:max-h-[calc(100dvh-var(--site-header-height)-32px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pb-2 lg:[scrollbar-width:thin]">
          <FilterPanel active={[sp.q, sp.county, sp.loc, sp.style, sp.max_days, sp.max_price].filter(Boolean).length}>
          <CleanGetForm base="/packages" className="space-y-5 rounded-[22px] bg-white p-5 shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3]">
            {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
            <Input name="q" defaultValue={sp.q} placeholder="Search packages" aria-label="Search packages" />
            <Filter label="County">
              <select name="county" defaultValue={sp.county ?? ""} className="h-10 w-full rounded-lg border border-input bg-white px-2 text-sm" aria-label="County"><option value="">All counties</option>{counties.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
            </Filter>
            <Filter label="Destination">
              <select name="loc" defaultValue={sp.loc ?? ""} className="h-10 w-full rounded-lg border border-input bg-white px-2 text-sm" aria-label="Destination">
                <option value="">All destinations</option>
                {locations.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
              </select>
            </Filter>
            <Filter label="Duration">
              {durations.map(([v, l]) => (
                <Radio key={v} name="max_days" value={v} label={l} checked={(sp.max_days ?? "") === v} />
              ))}
            </Filter>
            <Filter label="Type">
              <Radio name="style" value="" label="All types" checked={!sp.style} />
              {allStyles.map((s) => (
                <Radio key={s} name="style" value={s} label={`${s} (${styleCounts.get(s) ?? 0})`} checked={sp.style === s} />
              ))}
            </Filter>
            <Filter label="Price per person">
              {prices.map(([v, l]) => (
                <Radio key={v} name="max_price" value={v} label={l} checked={(sp.max_price ?? "") === v} />
              ))}
            </Filter>
            <Button type="submit" className="w-full">Apply filters</Button>
            {(sp.q || sp.county || sp.loc || sp.style || sp.max_days || sp.max_price) && (
              <Link href="/packages" className="block text-center text-xs font-bold text-brand hover:underline">Clear all filters</Link>
            )}
          </CleanGetForm>
          </FilterPanel>
        </aside>

        <div>
          {/* Tour types as quick chips (the same filter as the side panel) */}
          <nav aria-label="Tour types" className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
            <Link href={href({ style: undefined, page: undefined })} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${!sp.style ? "bg-brand text-white ring-brand" : "bg-white text-ink ring-sand-200 hover:ring-brand-300"}`}>All tours</Link>
            {allStyles.filter((x) => (styleCounts.get(x) ?? 0) > 0).map((x) => (
              <Link key={x} href={href({ style: x, page: undefined })} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${sp.style === x ? "bg-brand text-white ring-brand" : "bg-white text-ink ring-sand-200 hover:ring-brand-300"}`}>{x} <span className="opacity-70">{styleCounts.get(x)}</span></Link>
            ))}
          </nav>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              <strong className="text-ink">{total}</strong> {total === 1 ? "package" : "packages"} found
            </p>
            <CleanGetForm base="/packages" className="flex items-center gap-2 text-sm">
              {Object.entries(sp).filter(([k, v]) => k !== "sort" && k !== "page" && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <label htmlFor="sort" className="text-muted">Sort by</label>
              <AutoSubmitSelect id="sort" name="sort" defaultValue={sp.sort ?? "recommended"} options={[["recommended", "Recommended"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"], ["duration", "Shortest first"]]} />
            </CleanGetForm>
          </div>
          {packages.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-10 text-center">
              <SearchX className="mx-auto mb-3 size-8 text-muted" />
              <h2 className="text-xl font-extrabold">No matching packages</h2>
              <p className="mt-1 text-sm text-muted">No published tours match these filters yet. Try a different destination or wider price range.</p>
              <Button asChild variant="outline" className="mt-4"><Link href="/packages">Clear filters</Link></Button>
            </div>
          ) : (
            <div className="phone-grid grid gap-5 sm:grid-cols-2 2xl:gap-6">
              {packages.map((p) => <PackageCard key={p.id} p={p} />)}
            </div>
          )}
          <PageLinks page={page} pages={pages} href={href} />
          {packages.some((p) => p.is_sample) && <p className="mt-4 text-xs text-[#6d796e]">Packages marked “Sample offer” show illustrative prices, not live offers.</p>}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand"><Compass className="size-5" /></span><div><p className="font-bold">Run a travel business?</p><p className="text-sm text-muted">Publish your own tours and reach travellers directly.</p></div></div><Link href="/dashboard/company/packages/new" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-brand px-4 text-sm font-bold text-brand hover:bg-brand-mint"><Plus className="size-4" /> List a package</Link></div>
        </div>
      </div>
    </>
  );
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-extrabold">{label}</legend>
      <div className="space-y-0.5 text-sm">{children}</div>
    </fieldset>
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
