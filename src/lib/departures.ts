import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import { coverSrc } from "@/lib/cover";
import { whatsappFor } from "@/lib/utils";
import type { TripType } from "@/lib/constants";

export type BoardOperator = { name: string; slug: string; logo: string | null; verified: boolean; whatsapp: string | null };
export type BoardTrip = {
  id: string; slug: string; title: string; destination: string | null; locationSlug: string | null; locationName: string | null;
  days: number; nights: number; priceFrom: number | null; currency: string; cover: string | null; isSample: boolean; operator: BoardOperator;
};
export type BoardDeparture = { id: string; start: string; end: string; seatsTotal: number; seatsLeft: number; price: number | null; featured: boolean; trip: BoardTrip };

type Row = {
  id: string; slug: string; title: string; destination: string | null; duration_days: number; duration_nights: number; price_from: number | null;
  currency: string; cover_url: string | null; is_sample: boolean; location: { slug: string; name: string } | null;
  company: { name: string; slug: string; logo_url: string | null; whatsapp: string | null; phone: string | null; verified_until: string | null; licence_verified: boolean | null };
  departures: { id: string; start_date: string; end_date: string; seats_total: number; seats_left: number; price: number | null }[];
};

const today = () => new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10); // Nairobi date

/**
 * Published packages of one trip type with their upcoming departures, for /group-safaris and /hikes.
 * Returns dated departures (soonest first) and the trips that have no dates yet ("ask for dates").
 */
export async function getBoard(type: TripType) {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("packages")
    .select("id, slug, title, destination, duration_days, duration_nights, price_from, currency, cover_url, is_sample, location:locations(slug, name), company:companies!inner(name, slug, logo_url, whatsapp, phone, verified_until, licence_verified), departures(id, start_date, end_date, seats_total, seats_left, price)")
    .eq("status", "published")
    .eq("trip_type", type)
    .order("featured", { ascending: false })
    .limit(300);
  // Paid "featured departure" slots: pinned first while active.
  const { data: promos } = await supabase.from("departure_promotions").select("departure_id, ends_at").eq("status", "active").gt("ends_at", new Date().toISOString());
  const featured = new Set((promos ?? []).map((x) => x.departure_id as string));
  const now = today();
  const departures: BoardDeparture[] = [];
  const undated: BoardTrip[] = [];
  for (const r of (data ?? []) as unknown as Row[]) {
    const trip: BoardTrip = {
      id: r.id, slug: r.slug, title: r.title, destination: r.destination, locationSlug: r.location?.slug ?? null, locationName: r.location?.name ?? null,
      days: r.duration_days, nights: r.duration_nights, priceFrom: r.price_from, currency: r.currency, cover: coverSrc(r.id, r.cover_url), isSample: r.is_sample,
      operator: {
        name: r.company.name, slug: r.company.slug, logo: r.company.logo_url,
        verified: !!r.company.verified_until && r.company.verified_until.slice(0, 10) >= now,
        whatsapp: whatsappFor(r.company.whatsapp, r.company.phone),
      },
    };
    const upcoming = (r.departures ?? []).filter((d) => d.start_date >= now);
    if (!upcoming.length) undated.push(trip);
    for (const d of upcoming) departures.push({ id: d.id, start: d.start_date, end: d.end_date, seatsTotal: d.seats_total, seatsLeft: d.seats_left, price: d.price ?? r.price_from, featured: featured.has(d.id) && d.seats_left > 0, trip });
  }
  departures.sort((a, b) => Number(b.featured) - Number(a.featured) || a.start.localeCompare(b.start) || Number(a.trip.isSample) - Number(b.trip.isSample));
  undated.sort((a, b) => Number(a.isSample) - Number(b.isSample));
  return { departures, undated, today: now };
}

/** Narrows the board by the page's filters: month (YYYY-MM), destination slug, max price, and seats needed. */
export function filterBoard(list: BoardDeparture[], f: { month?: string; loc?: string; max_price?: string; seats?: string }) {
  const max = Number(f.max_price) || 0;
  const seats = Math.max(1, Number(f.seats) || 1);
  return list.filter((d) =>
    (!f.month || d.start.startsWith(f.month)) &&
    (!f.loc || d.trip.locationSlug === f.loc) &&
    (!max || (d.price != null && d.price <= max)) &&
    (d.seatsLeft <= 0 || d.seatsLeft >= seats),
  );
}
