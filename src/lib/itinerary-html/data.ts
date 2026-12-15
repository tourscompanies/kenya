import { dayTitle } from "@/lib/itinerary-pdf/day-title";
import { buildRoute, isInKenya } from "@/lib/itinerary-html/places";
import { durationLabel, formatKes, tripTitle, whatsappFor } from "@/lib/utils";

/** The ten HTML itinerary layouts a company can choose from. Ids match packages.itinerary_template. */
export const LAYOUTS = [
  { id: "safari", name: "Safari Classic", text: "Full photo cover, warm paper and photo day cards." },
  { id: "minimal", name: "Modern Minimal", text: "Big type, clean white space and a route timeline." },
  { id: "journal", name: "Travel Journal", text: "Polaroids, field-note cards and a hand-drawn route." },
  { id: "luxury", name: "Luxury Signature", text: "Framed, centred cover and elegant day rows." },
  { id: "coastal", name: "Coastal Escape", text: "Bright, rounded cards and a colour band of facts." },
  { id: "corporate", name: "Corporate Executive", text: "A tidy schedule table for groups and incentives." },
  { id: "poster", name: "Destination Poster", text: "Bold uppercase cover with a strip of photos." },
  { id: "signature", name: "Signature Poster", text: "Centred poster cover with a gold price badge." },
  { id: "quick", name: "Three-day Poster", text: "Short-trip poster with compact day cards." },
  { id: "planner", name: "Travel Planner", text: "Photo collage, script day headings, schedule and polaroids." },
] as const;
export type LayoutId = (typeof LAYOUTS)[number]["id"];
export const isLayout = (t: unknown): t is LayoutId => LAYOUTS.some((x) => x.id === t);

/** Site colours, used unless the company picks its own. */
export const BRAND = { primary: "#0D9482", accent: "#EF4300" };
export const SWATCHES: { name: string; primary: string; accent: string }[] = [
  { name: "Site colours", primary: "#0D9482", accent: "#EF4300" },
  { name: "Savanna", primary: "#3F5D3A", accent: "#C9892B" },
  { name: "Ocean", primary: "#0E6A8C", accent: "#F2A93B" },
  { name: "Midnight", primary: "#1B3450", accent: "#D4A24C" },
  { name: "Terracotta", primary: "#7A3E2B", accent: "#E07A3F" },
  { name: "Forest & lime", primary: "#14532D", accent: "#84CC16" },
];
export const isHex = (s: unknown): s is string => typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s);

/** Which photo goes where, chosen by the company. Empty means "pick automatically". */
export type ItineraryImages = { cover?: string | null; feature?: string | null; days?: (string | null)[] };

// blob: URLs are photos chosen in the public itinerary builder; they live only in that browser tab.
const okUrl = (u: unknown): u is string => typeof u === "string" && u.length < 600 && (/^https?:\/\/[^\s"'()<>]+$/.test(u) || /^\/[^\s"'()<>]*$/.test(u) || /^blob:https?:\/\/[^\s"'()<>]+$/.test(u));

/** Reads stored or posted image choices, keeping only safe URLs. */
export function parseImages(x: unknown): ItineraryImages {
  let o: unknown = x;
  if (typeof x === "string") { try { o = JSON.parse(x); } catch { return {}; } }
  if (!o || typeof o !== "object") return {};
  const r = o as Record<string, unknown>;
  return {
    cover: okUrl(r.cover) ? r.cover : null,
    feature: okUrl(r.feature) ? r.feature : null,
    days: Array.isArray(r.days) ? r.days.slice(0, 60).map((d) => (okUrl(d) ? d : null)) : [],
  };
}

export type ItineraryView = {
  title: string; summary: string; overview: string; destination: string | null; duration: string; days: number; style: string | null;
  price: string | null; groupMax: number | null; minAge: number | null; highlights: string[];
  plan: { day: number; title: string; text: string; stay: string | null; meals: ("breakfast" | "lunch" | "dinner")[] }[]; inclusions: string[]; exclusions: string[]; goodToKnow: string[];
  cover: string | null; photos: string[]; url: string;
  /** The company's own picks: the feature photo and a photo per day (null = automatic). */
  feature: string | null; dayPhotos: (string | null)[];
  route: ReturnType<typeof buildRoute>;
  /** Which map the route is drawn on; "auto" picks the world map when a stop is outside Kenya. */
  map: "kenya" | "world"; mapChoice: "auto" | "kenya" | "world";
  company: { name: string; logo: string | null; phone: string | null; email: string | null; whatsapp: string | null; website: string | null; licenceChecked: boolean };
  preparedFor: string | null; date: string; sample: boolean; colours: { primary: string; accent: string };
};

type Pkg = {
  slug: string; title: string; summary: string | null; description: string | null; destination: string | null; travel_style: string | null;
  duration_days: number; duration_nights: number; price_from: number | null; currency: string; group_size_max: number | null; min_age: number | null;
  highlights: string[] | null; itinerary: { day: number; title: string; text: string; stay?: string | null; meals?: string[] | null }[] | null; inclusions: string[] | null; exclusions: string[] | null;
  good_to_know: string[] | null; cover_url: string | null; gallery: string[] | null; is_sample?: boolean;
  itinerary_primary?: string | null; itinerary_accent?: string | null;
  itinerary_images?: unknown; itinerary_route?: string[] | null; itinerary_map?: string | null;
};
type Co = { name: string; logo_url: string | null; phone: string | null; email: string | null; whatsapp: string | null; website: string | null; licence_verified: boolean };

const strip = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

/** Description as plain text, without import notes ("Source: …") or a repeat of the summary. */
function overview(html: string | null, summary: string | null) {
  const sum = (summary ?? "").trim();
  return (html ?? "").split(/<\/p>|\n\s*\n/i).map(strip).filter((x) => x && !/^(cover image )?source:/i.test(x) && x !== sum).join("\n\n").slice(0, 900);
}

export function toView(p: Pkg, c: Co, opts: { preparedFor?: string | null; siteUrl: string }): ItineraryView {
  const wa = whatsappFor(c.whatsapp, c.phone);
  const picks = parseImages(p.itinerary_images);
  const cover = picks.cover || p.cover_url;
  const gallery = Array.from(new Set([p.cover_url, ...(p.gallery ?? [])].filter((g): g is string => !!g))).filter((g) => g !== cover);
  const mapChoice = p.itinerary_map === "kenya" || p.itinerary_map === "world" ? p.itinerary_map : "auto";
  const plan = (p.itinerary ?? []).filter((d) => d && (d.title || d.text)).map((d, i) => ({ day: d.day || i + 1, title: dayTitle(d.title, d.day || i + 1), text: strip(d.text ?? ""), stay: d.stay?.trim() || null, meals: (d.meals ?? []).filter((m): m is "breakfast" | "lunch" | "dinner" => ["breakfast", "lunch", "dinner"].includes(m)) }));
  const route = buildRoute(plan, p.itinerary_route, p.destination);
  return {
    title: tripTitle(p.title, c.name),
    summary: (p.summary ?? "").trim(),
    overview: overview(p.description, p.summary),
    destination: p.destination,
    duration: durationLabel(p.duration_days, p.duration_nights),
    days: p.duration_days,
    style: p.travel_style,
    price: p.price_from != null ? formatKes(p.price_from, p.currency) : null,
    groupMax: p.group_size_max,
    minAge: p.min_age,
    highlights: (p.highlights ?? []).filter(Boolean).slice(0, 6),
    plan,
    inclusions: (p.inclusions ?? []).filter(Boolean),
    exclusions: (p.exclusions ?? []).filter(Boolean),
    goodToKnow: (p.good_to_know ?? []).filter(Boolean).slice(0, 8),
    cover,
    photos: gallery,
    feature: picks.feature ?? null,
    dayPhotos: plan.map((_, i) => picks.days?.[i] ?? null),
    route,
    mapChoice,
    map: mapChoice === "auto" ? (route.stops.some((s) => !isInKenya(s.lat, s.lng)) ? "world" : "kenya") : mapChoice,
    url: `${opts.siteUrl}/packages/${p.slug}`,
    company: { name: c.name, logo: c.logo_url, phone: c.phone, email: c.email, whatsapp: wa ? `+${wa}` : null, website: c.website, licenceChecked: !!c.licence_verified },
    preparedFor: opts.preparedFor ?? null,
    date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
    sample: !!p.is_sample,
    colours: { primary: isHex(p.itinerary_primary) ? p.itinerary_primary : BRAND.primary, accent: isHex(p.itinerary_accent) ? p.itinerary_accent : BRAND.accent },
  };
}
