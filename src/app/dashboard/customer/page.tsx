import { createClient } from "@/lib/supabase/server";
import { getCountyStats } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import { countyImage } from "@/lib/fallback-images";
import { formatDate } from "@/lib/utils";
import { myEnquiries, mySaved } from "./data";
import { WanderHome, type WanderPlace, type WanderWeather } from "./wander-home";

const SKY = "https://images.unsplash.com/photo-1519659528534-7fd733a832a0?auto=format&fit=crop&w=500&q=70";
const INSPIRATION = "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1000&q=70";

const WEATHER_CODES: [number, string][] = [[0, "Sunny"], [2, "Partly cloudy"], [3, "Cloudy"], [48, "Foggy"], [57, "Drizzle"], [67, "Rain"], [77, "Snow"], [82, "Showers"], [99, "Thunderstorms"]];

/** Current weather for a Kenyan town from Open-Meteo (free, no key). Cached for 30 minutes; the card hides the number if it fails. */
async function weatherFor(town: string): Promise<WanderWeather> {
  try {
    const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(town)}&count=1&countryCode=KE`, { next: { revalidate: 86400 } }).then((r) => r.json());
    const g = geo?.results?.[0];
    if (!g) return null;
    const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,weather_code`, { next: { revalidate: 1800 } }).then((r) => r.json());
    const code = Number(w?.current?.weather_code);
    if (!Number.isFinite(w?.current?.temperature_2m)) return null;
    return { temp: w.current.temperature_2m, label: WEATHER_CODES.find(([max]) => code <= max)?.[1] ?? "Clear", place: `${town}, Kenya` };
  } catch {
    return null;
  }
}

export default async function CustomerHome() {
  const v = (await getViewer())!;
  const supabase = await createClient();
  const [enquiries, saved, counties] = await Promise.all([myEnquiries(v.id, 50), mySaved(v.id), getCountyStats()]);

  const ranked = [...counties].sort((a, b) => Number(b.featured) - Number(a.featured) || Number(!!b.image_url) - Number(!!a.image_url) || b.companies - a.companies);
  const places: WanderPlace[] = ranked.slice(0, 12).map((c) => ({
    slug: c.slug, name: c.name, capital: c.capital, description: c.description, image: c.image_url ?? countyImage(c.slug, 900),
    companies: c.companies, hotels: c.hotels, tours: c.tours,
  }));

  const today = new Date().toISOString().slice(0, 10);
  const next = enquiries.filter((e) => e.travel_date && e.travel_date >= today).sort((a, b) => a.travel_date!.localeCompare(b.travel_date!))[0] ?? enquiries[0];
  let trip = null;
  if (next) {
    const listing = next.package ? { t: next.package.title, h: `/packages/${next.package.slug}`, table: "packages" as const, slug: next.package.slug }
      : next.hotel ? { t: next.hotel.name, h: `/hotels/${next.hotel.slug}`, table: "hotels" as const, slug: next.hotel.slug }
      : next.vehicle ? { t: next.vehicle.name, h: `/car-hire/${next.vehicle.slug}`, table: "vehicles" as const, slug: next.vehicle.slug }
      : { t: next.company?.name ?? "Your enquiry", h: next.company ? `/companies/${next.company.slug}` : "/dashboard/customer/enquiries", table: "companies" as const, slug: next.company?.slug ?? "" };
    const { data: img } = listing.slug ? await supabase.from(listing.table).select("cover_url").eq("slug", listing.slug).maybeSingle() : { data: null };
    trip = {
      title: listing.t, href: listing.h, image: (img as { cover_url: string | null } | null)?.cover_url ?? null,
      date: next.travel_date ? formatDate(next.travel_date) : null, people: next.travellers, status: next.status.replace(/_/g, " "),
    };
  }

  const s = saved[0];
  const savedCard = s
    ? {
        title: s.package?.title ?? s.hotel?.name ?? s.vehicle?.name ?? s.company?.name ?? "Saved item",
        href: s.package ? `/packages/${s.package.slug}` : s.hotel ? `/hotels/${s.hotel.slug}` : s.vehicle ? `/car-hire/${s.vehicle.slug}` : s.company ? `/companies/${s.company.slug}` : "/dashboard/customer/saved",
        image: s.package?.cover_url ?? s.hotel?.cover_url ?? s.vehicle?.cover_url ?? s.company?.logo_url ?? null,
        count: saved.length,
      }
    : null;

  const weather = await weatherFor(places[0]?.capital ?? "Nairobi");
  const first = v.fullName.split(" ")[0] || "Explorer";
  return <WanderHome first={first} avatar={null} places={places} trip={trip} saved={savedCard} weather={weather} inspiration={INSPIRATION} sky={SKY} />;
}
