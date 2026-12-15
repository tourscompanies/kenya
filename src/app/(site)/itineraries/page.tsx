import type { Metadata } from "next";
import Link from "next/link";
import { canonicalAlt } from "@/lib/utils";
import { TRAVEL_STYLES } from "@/lib/constants";
import { FileDown, Route, SearchX, ShieldCheck, Wallet } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { FilterPanel } from "@/components/site/filter-panel";
import { Input } from "@/components/ui/input";
import { AutoSubmitSelect } from "@/components/site/auto-submit-select";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { getCounties } from "@/lib/queries";
import { PageLinks } from "@/components/site/page-links";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { PageHero } from "@/components/site/page-hero";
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
  const items = (res.data ?? []) as ItineraryResult[];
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

  return (
    <>
      <JsonLd data={[webPageLd("CollectionPage", "/itineraries", "Kenya itineraries"), itemListLd("Kenya itineraries", items.map((i) => ({ url: `/packages/${i.slug}`, name: i.title, image: i.cover_url })))]} />
      <PageHero crumb={[{ label: "Itineraries" }]} title="Itineraries for your Kenya trip" text="Day-by-day plans from Kenyan tour companies. Compare routes and budgets, then download a designed PDF to keep or share." />

      <div className="wrap mt-5 grid gap-3 sm:grid-cols-3">
        {([
          [Route, "Every day planned", "See exactly where each day goes before you enquire."],
          [FileDown, "Free PDF download", "Sign in once and keep any itinerary offline."],
          [ShieldCheck, "Straight from operators", "Ask for their TRA licence before you pay."],
        ] as const).map(([Icon, t, d]) => (
          <div key={t} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand"><Icon className="size-5" /></span>
            <span><strong className="block">{t}</strong><span className="text-sm text-muted">{d}</span></span>
          </div>
        ))}
      </div>

      <div className="wrap grid section-gap section-space lg:grid-cols-[270px_minmax(0,1fr)]">
        <aside>
          <FilterPanel active={active}>
            <form action="/itineraries" method="get" className="space-y-5 rounded-[22px] bg-white p-5 ring-1 ring-[#e6ebe3] lg:sticky lg:top-24">
              {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
              <Input name="q" defaultValue={sp.q} placeholder="Search itineraries" aria-label="Search itineraries" />
              <Filter label="Budget per person" icon={<Wallet className="size-4 text-brand" />}>
                {BUDGETS.map(([v, l]) => <Radio key={v} name="budget" value={v} label={l} checked={(sp.budget ?? "") === v} />)}
              </Filter>
              <Filter label="Trip length">
                {LENGTHS.map(([v, l]) => <Radio key={v} name="length" value={v} label={l} checked={(sp.length ?? "") === v} />)}
              </Filter>
              <Filter label="County">
                <select name="county" defaultValue={sp.county ?? ""} className="h-11 w-full rounded-lg border border-input bg-white px-2 text-sm" aria-label="County">
                  <option value="">All counties</option>
                  {counties.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              </Filter>
              {allStyles.length > 0 && (
                <Filter label="Trip type">
                  <Radio name="style" value="" label="All types" checked={!sp.style} />
                  {allStyles.map((s) => <Radio key={s} name="style" value={s} label={`${s} (${styleCounts.get(s)})`} checked={sp.style === s} />)}
                </Filter>
              )}
              <Button type="submit" className="w-full">Apply filters</Button>
              {active > 0 && <Link href="/itineraries" className="block text-center text-sm font-bold text-brand hover:underline">Clear all filters</Link>}
              <p className="text-xs text-muted">Prices in US dollars are shown in their own currency and compared in KSh at an approximate rate.</p>
            </form>
          </FilterPanel>
        </aside>

        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted"><strong className="text-ink">{total}</strong> {total === 1 ? "itinerary" : "itineraries"} found</p>
            <form action="/itineraries" method="get" className="flex items-center gap-2 text-sm">
              {Object.entries(sp).filter(([k, v]) => k !== "sort" && k !== "page" && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <label htmlFor="sort" className="text-muted">Sort by</label>
              <AutoSubmitSelect id="sort" name="sort" defaultValue={sp.sort ?? "recommended"} options={[["recommended", "Recommended"], ["popular", "Most downloaded"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"], ["duration", "Shortest first"]]} />
            </form>
          </div>
          {items.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-10 text-center">
              <SearchX className="mx-auto mb-3 size-8 text-muted" />
              <h2 className="text-xl font-extrabold">No itineraries match</h2>
              <p className="mt-1 text-sm text-muted">Try a wider budget or a different trip length.</p>
              <Button asChild variant="outline" className="mt-4"><Link href="/itineraries">Clear filters</Link></Button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">{items.map((it) => <ItineraryCard key={it.id} it={it} />)}</div>
          )}
          <PageLinks page={page} pages={pages} href={href} />
        </div>
      </div>
    </>
  );
}

function Filter({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 flex items-center gap-1.5 text-sm font-extrabold">{icon}{label}</legend>
      <div className="space-y-0.5 text-sm">{children}</div>
    </fieldset>
  );
}

function Radio({ name, value, label, checked }: { name: string; value: string; label: string; checked: boolean }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition hover:bg-[#f2f5f0] has-[:checked]:bg-brand-mint has-[:checked]:font-semibold has-[:checked]:text-brand">
      <input type="radio" name={name} value={value} defaultChecked={checked} className="size-4 accent-[#0d9482]" />
      {label}
    </label>
  );
}
