import type { Metadata } from "next";
import { withCovers } from "@/lib/cover";
import Link from "next/link";
import { canonicalAlt } from "@/lib/utils";
import { TRAVEL_STYLES } from "@/lib/constants";
import { Clock, Compass, FileDown, MapPin, Route, Search, SearchX, ShieldCheck, Wallet } from "@/lib/icons";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { FilterPanel } from "@/components/site/filter-panel";
import { AutoSubmitSelect } from "@/components/site/auto-submit-select";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { getCounties } from "@/lib/queries";
import { PageLinks } from "@/components/site/page-links";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { ItineraryCard, type ItineraryResult } from "@/components/site/itinerary-card";

export const revalidate = 120;

type SP = Promise<Record<string, string | undefined>>;
const PER_PAGE = 12;

// Budget bands in KSh per person. Trips priced in dollars are converted at an approximate fixed rate.
const BUDGETS: [string, string, number | null, number | null][] = [
  ["", "Any budget", null, null],
  ["u30", "Under KSh 30,000", null, 30000],
  ["30-60", "KSh 30,000 – 60,000", 30000, 60000],
  ["60-120", "KSh 60,000 – 120,000", 60000, 120000],
  ["120-250", "KSh 120,000 – 250,000", 120000, 250000],
  ["250p", "Over KSh 250,000", 250000, null],
];
const LENGTHS: [string, string, number | null, number | null][] = [
  ["", "Any length", null, null],
  ["day", "Day trip", null, 1],
  ["short", "2–3 days", 2, 3],
  ["week", "4–7 days", 4, 7],
  ["long", "8 days or more", 8, null],
];

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  return {
    title: "Kenya Itineraries: Day-by-Day Safari & Holiday Plans (PDF)",
    description: "Browse day-by-day itineraries from Kenyan tour companies. Filter by budget, trip length, county and trip type, then download a designed PDF of the plan.",
    alternates: canonicalAlt("/itineraries"),
    robots: Object.values(sp).some(Boolean) ? { index: false, follow: true } : undefined,
  };
}

export default async function ItinerariesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const budget = BUDGETS.find(([k]) => k === sp.budget) ?? BUDGETS[0];
  const length = LENGTHS.find(([k]) => k === sp.length) ?? LENGTHS[0];
  const supabase = await createClient();
  const [counties, styles, res] = await Promise.all([
    getCounties(),
    supabase.rpc("package_styles"),
    supabase.rpc("search_itineraries", {
      q: sp.q || null, county: sp.county || null, style: sp.style || null,
      min_days: length[2], max_days: length[3], min_kes: budget[2], max_kes: budget[3],
      sort: sp.sort || "recommended", lim: PER_PAGE, off: (page - 1) * PER_PAGE,
    }),
  ]);
  const items = withCovers(res.data as ItineraryResult[] | null);
  const total = Number(items[0]?.total ?? 0);
  const pages = Math.ceil(total / PER_PAGE);
  const styleCounts = new Map(((styles.data ?? []) as { travel_style: string; n: number }[]).map((s) => [s.travel_style, s.n]));
  const allStyles = [...new Set([...TRAVEL_STYLES, ...styleCounts.keys()])].filter((s) => (styleCounts.get(s) ?? 0) > 0);
  const active = [sp.q, sp.county, sp.style, sp.budget, sp.length].filter(Boolean).length;
  const href = ({ page: pg }: { page?: string }) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, page: pg })) if (v) p.set(k, v);
    return `/itineraries${p.size ? `?${p}` : ""}`;
  };

  const chip = (name: string, value: string, label: string, on: boolean) => (
    <label key={name + value} className="cursor-pointer">
      <input type="radio" name={name} value={value} defaultChecked={on} className="peer sr-only" />
      <span className="inline-flex min-h-10 items-center rounded-full border-[1.5px] border-sand-200 bg-white px-3.5 text-sm font-semibold text-ink transition peer-checked:border-brand-800 peer-checked:bg-brand-800 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400 hover:border-brand-400">{label}</span>
    </label>
  );

  return (
    <div className="bg-sand">
      <JsonLd data={[webPageLd("CollectionPage", "/itineraries", "Kenya itineraries"), itemListLd("Kenya itineraries", items.map((i) => ({ url: `/packages/${i.slug}`, name: i.title, image: i.cover_url })))]} />

      <header className="wrap pb-8 pt-6 sm:pt-8">
        <Breadcrumbs className="mb-5" items={[{ label: "Itineraries" }]} />
        <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div>
            <p className="mb-3 flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.16em] text-ink before:h-0.5 before:w-7 before:rounded-full before:bg-accent-500 before:content-['']">Day-by-day trip plans</p>
            <h1 className="text-[clamp(34px,5vw,60px)] font-extrabold leading-[1.02] tracking-[-0.04em] text-ink">Itineraries for your <span className="text-brand-600">Kenya trip</span></h1>
            <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#46564f]">Compare routes, days and budgets from Kenyan tour companies, then download a designed PDF to keep or share.</p>
          </div>
          <form action="/itineraries" method="get" className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-[0_18px_40px_-24px_#064a4259] ring-1 ring-sand-200">
            {Object.entries(sp).filter(([k, v]) => k !== "q" && k !== "page" && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <Search className="size-5 shrink-0 text-muted" />
            <input name="q" defaultValue={sp.q} placeholder="Maasai Mara, beach, 5 days…" aria-label="Search itineraries" className="h-12 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-[#8b948f]" />
            <button className="h-12 shrink-0 rounded-full bg-brand-800 px-5 text-sm font-bold text-white hover:bg-brand-900">Search</button>
          </form>
        </div>
        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-[#46564f]">
          {([[Route, "Every day planned"], [FileDown, "Free PDF with a traveller account"], [ShieldCheck, "Straight from the operator"]] as const).map(([Icon, t]) => (
            <li key={t} className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-full bg-white text-brand-600 ring-1 ring-sand-200"><Icon className="size-4" /></span>{t}</li>
          ))}
        </ul>
      </header>

      <div className="wrap grid gap-8 pb-16 lg:grid-cols-[290px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-[calc(var(--site-header-height)+16px)] lg:max-h-[calc(100dvh-var(--site-header-height)-32px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pb-2 lg:[scrollbar-width:thin]">
          <FilterPanel active={active}>
            <form action="/itineraries" method="get" className="space-y-6 rounded-[24px] bg-white p-5 ring-1 ring-sand-200">
              {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
              {sp.q && <input type="hidden" name="q" value={sp.q} />}
              <Filter label="Budget per person" icon={<Wallet className="size-4 text-brand-600" />}>
                <div className="flex flex-wrap gap-2">{BUDGETS.map(([v, l]) => chip("budget", v, l.replace("KSh ", ""), (sp.budget ?? "") === v))}</div>
              </Filter>
              <Filter label="Trip length" icon={<Clock className="size-4 text-brand-600" />}>
                <div className="flex flex-wrap gap-2">{LENGTHS.map(([v, l]) => chip("length", v, l, (sp.length ?? "") === v))}</div>
              </Filter>
              <Filter label="County" icon={<MapPin className="size-4 text-brand-600" />}>
                <select name="county" defaultValue={sp.county ?? ""} className="h-12 w-full rounded-xl border-[1.5px] border-sand-200 bg-white px-3 text-[15px] font-semibold" aria-label="County">
                  <option value="">All counties</option>
                  {counties.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </Filter>
              {allStyles.length > 0 && (
                <Filter label="Trip type" icon={<Compass className="size-4 text-brand-600" />}>
                  <div className="flex flex-wrap gap-2">
                    {chip("style", "", "All", !sp.style)}
                    {allStyles.map((st) => chip("style", st, `${st} · ${styleCounts.get(st)}`, sp.style === st))}
                  </div>
                </Filter>
              )}
              <div className="space-y-2 border-t border-dashed border-sand-200 pt-5">
                <button className="h-12 w-full rounded-full bg-brand-800 text-[15px] font-bold text-white hover:bg-brand-900">Show itineraries</button>
                {active > 0 && <Link href="/itineraries" className="flex h-11 items-center justify-center rounded-full text-sm font-bold text-brand-700 hover:bg-brand-50">Clear all filters</Link>}
              </div>
              <p className="text-xs leading-relaxed text-muted">Dollar prices show as listed and are compared in KSh at an approximate rate.</p>
            </form>
          </FilterPanel>
        </aside>

        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[15px] text-muted"><strong className="text-ink">{total}</strong> {total === 1 ? "itinerary" : "itineraries"}{sp.q ? <> for “<strong className="text-ink">{sp.q}</strong>”</> : null}</p>
            <form action="/itineraries" method="get" className="flex items-center gap-2 text-sm">
              {Object.entries(sp).filter(([k, v]) => k !== "sort" && k !== "page" && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <label htmlFor="sort" className="text-muted">Sort</label>
              <AutoSubmitSelect id="sort" name="sort" defaultValue={sp.sort ?? "recommended"} options={[["recommended", "Recommended"], ["popular", "Most downloaded"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"], ["duration", "Shortest first"]]} />
            </form>
          </div>
          {items.length === 0 ? (
            <div className="rounded-[24px] bg-white p-12 text-center ring-1 ring-sand-200">
              <span className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-sand text-muted"><SearchX className="size-7" /></span>
              <h2 className="text-2xl font-extrabold tracking-tight">No itineraries match</h2>
              <p className="mt-1 text-muted">Try a wider budget or a different trip length.</p>
              <Link href="/itineraries" className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-800 px-5 text-sm font-bold text-white">Clear filters</Link>
            </div>
          ) : (
            <div className="phone-grid grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">{items.map((it) => <ItineraryCard key={it.id} it={it} />)}</div>
          )}
          <PageLinks page={page} pages={pages} href={href} />
        </div>
      </div>
    </div>
  );
}

function Filter({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 flex items-center gap-2 text-[15px] font-extrabold text-ink">{icon}{label}</legend>
      {children}
    </fieldset>
  );
}
