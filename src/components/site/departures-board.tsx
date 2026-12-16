import Link from "next/link";
import { CalendarDays, Plus, SearchX, ShieldCheck } from "@/lib/icons";
import { filterBoard, getBoard } from "@/lib/departures";
import { CONTACT_PHONE, cn, waNumber } from "@/lib/utils";
import type { TripType } from "@/lib/constants";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { PageHero } from "./page-hero";
import { DepartureCard, UndatedTripCard } from "./departure-card";

export type BoardFilters = { month?: string; loc?: string; max_price?: string; seats?: string };

const COPY = {
  group_joining: {
    path: "/group-safaris", crumb: "Group joining safaris", noun: "group safari", nouns: "group safaris",
    title: "Group joining safaris in Kenya",
    text: "Join a shared safari on a fixed date and pay less. See every upcoming departure, how many seats are left and the price per person, then book your seat on WhatsApp.",
    empty: "No group departures are posted for these dates yet.",
    prices: [["", "Any price"], ["15000", "Under KSh 15,000"], ["30000", "Under KSh 30,000"], ["50000", "Under KSh 50,000"], ["80000", "Under KSh 80,000"]],
  },
  hike: {
    path: "/hikes", crumb: "Hikes", noun: "hike", nouns: "hikes",
    title: "Group hikes in Kenya",
    text: "Weekend hikes and outdoor days out from Kenyan tour companies and hiking groups: Longonot, Ngong Hills, Mt Kenya and more. Pick a date, check seats left and book on WhatsApp.",
    empty: "No hikes are posted for these dates yet.",
    prices: [["", "Any price"], ["2000", "Under KSh 2,000"], ["4000", "Under KSh 4,000"], ["8000", "Under KSh 8,000"], ["20000", "Under KSh 20,000"]],
  },
} as const;

export function boardCopy(type: Exclude<TripType, "private">) { return COPY[type]; }

function monthOptions(today: string) {
  const [y, m] = today.split("-").map(Number);
  return Array.from({ length: 8 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    return [d.toISOString().slice(0, 7), d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })] as const;
  });
}

const select = "h-11 w-full rounded-xl border border-input bg-white px-3 text-sm font-semibold";

/** Public list of upcoming departures for one trip type, with filters, operator call-to-action and the trips that have no dates yet. */
export async function DeparturesBoard({ type, filters }: { type: Exclude<TripType, "private">; filters: BoardFilters }) {
  const c = COPY[type];
  const { departures, undated, today } = await getBoard(type);
  const shown = filterBoard(departures, filters);
  const filtering = Object.values(filters).some(Boolean);
  const locations = [...new Map(departures.filter((d) => d.trip.locationSlug).map((d) => [d.trip.locationSlug!, d.trip.locationName!])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const siteNumber = waNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) ?? waNumber(CONTACT_PHONE);
  const open = departures.filter((d) => d.seatsLeft > 0 && !d.trip.isSample);
  const seatsOpen = open.reduce((n, d) => n + d.seatsLeft, 0);

  return (
    <>
      <JsonLd data={[webPageLd("CollectionPage", c.path, c.title, c.text), itemListLd(c.title, shown.filter((d) => !d.trip.isSample).slice(0, 30).map((d) => ({ url: `/packages/${d.trip.slug}?dep=${d.id}`, name: `${d.trip.title} (${d.start})`, image: d.trip.cover })))]} />
      <PageHero crumb={[{ label: c.crumb }]} title={c.title} text={c.text}>
        {open.length > 0 && (
          <p className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" />{open.length} upcoming {open.length === 1 ? "departure" : "departures"}</span>
            <span>{seatsOpen} seats open</span>
          </p>
        )}
      </PageHero>

      <div className="wrap section-space">
        <form method="get" action={c.path} className="grid gap-3 rounded-[22px] bg-white p-4 shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3] sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
          <label className="text-xs font-bold text-muted">Month
            <select name="month" defaultValue={filters.month ?? ""} className={cn(select, "mt-1")}><option value="">Any month</option>{monthOptions(today).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label className="text-xs font-bold text-muted">Destination
            <select name="loc" defaultValue={filters.loc ?? ""} className={cn(select, "mt-1")}><option value="">All destinations</option>{locations.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label className="text-xs font-bold text-muted">Price per person
            <select name="max_price" defaultValue={filters.max_price ?? ""} className={cn(select, "mt-1")}>{c.prices.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label className="text-xs font-bold text-muted">Seats needed
            <select name="seats" defaultValue={filters.seats ?? ""} className={cn(select, "mt-1")}><option value="">Any</option>{[1, 2, 3, 4, 5, 6, 8, 10].map((n) => <option key={n} value={n}>{n}+ seats</option>)}</select>
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className="h-11 flex-1 rounded-xl bg-brand-800 px-5 text-sm font-bold text-white hover:bg-brand-900 lg:flex-none">Show {c.nouns}</button>
            {filtering && <Link href={c.path} className="grid h-11 place-items-center px-2 text-xs font-bold text-brand-700 hover:underline">Clear</Link>}
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted"><strong className="text-ink">{shown.length}</strong> {shown.length === 1 ? "departure" : "departures"}{filtering ? " match your filters" : " coming up"}</p>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"><ShieldCheck className="size-4 text-[#1679c6]" /> Blue tick = documents checked by our team</p>
        </div>

        {shown.length ? (
          <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((d) => <DepartureCard key={d.id} d={d} siteNumber={siteNumber} />)}
          </div>
        ) : (
          <div className="mt-4 rounded-[26px] bg-white p-8 text-center ring-1 ring-sand-200 sm:p-12">
            <SearchX className="mx-auto size-10 text-brand-600" />
            <p className="mt-3 text-lg font-extrabold text-ink">{c.empty}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">{undated.length ? `Try other dates, or ask one of the operators below for their next ${c.noun}.` : `Tell us your dates and we’ll find you a ${c.noun}.`}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {filtering && <Link href={c.path} className="inline-flex h-11 items-center rounded-full bg-brand-800 px-5 text-sm font-bold text-white">See all dates</Link>}
              <Link href="/plan-safari" className="inline-flex h-11 items-center rounded-full px-5 text-sm font-bold text-brand-800 ring-1 ring-sand-200 hover:ring-brand-400">Ask us to find one</Link>
            </div>
          </div>
        )}

        {undated.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink">More {c.nouns}: ask for the next date</h2>
            <p className="mt-1 text-sm text-muted">These operators run this trip regularly but haven’t posted dates yet.</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{undated.slice(0, 18).map((t) => <UndatedTripCard key={t.id} trip={t} />)}</div>
          </section>
        )}

        <section className="mt-12 flex flex-col items-start justify-between gap-4 rounded-[26px] bg-brand-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-xl font-extrabold">Running {c.nouns}? Fill your seats here.</p>
            <p className="mt-1 max-w-xl text-sm text-white/80">Add your trip as a package, set the trip type to “{type === "hike" ? "Hike" : "Group joining"}”, then post your dates and seats. Travellers book straight to your WhatsApp. Share your departure link in Facebook groups instead of posting flyers.</p>
          </div>
          <Link href="/dashboard/company/packages/new" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-accent-500 px-6 text-sm font-bold text-white hover:bg-accent-600"><Plus className="size-4" /> Post a departure</Link>
        </section>
      </div>
    </>
  );
}
