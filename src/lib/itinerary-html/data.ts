import { dayTitle } from "@/lib/itinerary-pdf/day-title";
import { durationLabel, formatKes, tripTitle, whatsappFor } from "@/lib/utils";

/** The nine HTML itinerary layouts a company can choose from. Ids match packages.itinerary_template. */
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

export type ItineraryView = {
  title: string; summary: string; overview: string; destination: string | null; duration: string; days: number; style: string | null;
  price: string | null; groupMax: number | null; minAge: number | null; highlights: string[];
  plan: { day: number; title: string; text: string }[]; inclusions: string[]; exclusions: string[]; goodToKnow: string[];
  cover: string | null; photos: string[]; url: string;
  company: { name: string; logo: string | null; phone: string | null; email: string | null; whatsapp: string | null; website: string | null; licenceChecked: boolean };
  preparedFor: string | null; date: string; sample: boolean; colours: { primary: string; accent: string };
};

type Pkg = {
  slug: string; title: string; summary: string | null; description: string | null; destination: string | null; travel_style: string | null;
  duration_days: number; duration_nights: number; price_from: number | null; currency: string; group_size_max: number | null; min_age: number | null;
  highlights: string[] | null; itinerary: { day: number; title: string; text: string }[] | null; inclusions: string[] | null; exclusions: string[] | null;
  good_to_know: string[] | null; cover_url: string | null; gallery: string[] | null; is_sample?: boolean;
  itinerary_primary?: string | null; itinerary_accent?: string | null;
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
  const gallery = Array.from(new Set((p.gallery ?? []).filter(Boolean))).filter((g) => g !== p.cover_url);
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
    plan: (p.itinerary ?? []).filter((d) => d && (d.title || d.text)).map((d, i) => ({ day: d.day || i + 1, title: dayTitle(d.title, d.day || i + 1), text: strip(d.text ?? "") })),
    inclusions: (p.inclusions ?? []).filter(Boolean),
    exclusions: (p.exclusions ?? []).filter(Boolean),
    goodToKnow: (p.good_to_know ?? []).filter(Boolean).slice(0, 8),
    cover: p.cover_url,
    photos: gallery,
    url: `${opts.siteUrl}/packages/${p.slug}`,
    company: { name: c.name, logo: c.logo_url, phone: c.phone, email: c.email, whatsapp: wa ? `+${wa}` : null, website: c.website, licenceChecked: !!c.licence_verified },
    preparedFor: opts.preparedFor ?? null,
    date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
    sample: !!p.is_sample,
    colours: { primary: isHex(p.itinerary_primary) ? p.itinerary_primary : BRAND.primary, accent: isHex(p.itinerary_accent) ? p.itinerary_accent : BRAND.accent },
  };
}
