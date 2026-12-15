import "server-only";
import { toPlain } from "@/lib/rich-text";
import { durationLabel, formatKes, siteUrl, tripTitle, whatsappFor } from "@/lib/utils";
import type { ItineraryDay } from "@/lib/types";

export { TEMPLATES, isTemplate, type TemplateId } from "./meta";

/** Everything a template draws. Images are JPEG/PNG bytes, because the PDF library can't read WebP. */
export type ItineraryDoc = {
  title: string;
  summary: string;
  overview: string;
  destination: string | null;
  duration: string;
  style: string | null;
  price: string | null;
  priceNote: string | null;
  groupMax: number | null;
  minAge: number | null;
  languages: string[];
  highlights: string[];
  days: { day: number; title: string; text: string }[];
  inclusions: string[];
  exclusions: string[];
  goodToKnow: string[];
  cover: Buffer | null;
  photos: Buffer[];
  url: string;
  company: { name: string; logo: Buffer | null; phone: string | null; email: string | null; whatsapp: string | null; website: string | null; licenceChecked: boolean };
  preparedFor: string | null;
  sample: boolean;
};

export { dayTitle } from "./day-title";
import { dayTitle } from "./day-title";

/** The description as plain text, without import notes ("Source: …") or a repeat of the summary. */
export function overviewText(html: string | null, summary: string | null) {
  const paras = (html ?? "").split(/<\/p>|\n\s*\n/i).map((x) => toPlain(x)).filter((x) => x && !/^(cover image )?source:/i.test(x));
  const sum = (summary ?? "").trim();
  return paras.filter((x) => !sum || x !== sum).join("\n\n").slice(0, 1400);
}

/** Fetch a picture and turn it into a JPEG the PDF can embed. Never throws: a missing photo just isn't drawn. */
export async function toJpeg(src: string | null | undefined, width = 1400): Promise<Buffer | null> {
  if (!src) return null;
  try {
    const url = src.startsWith("/") ? `${siteUrl()}${src}` : src;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const sharp = (await import("sharp")).default;
    return await sharp(Buffer.from(await res.arrayBuffer())).rotate().resize({ width, withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
  } catch {
    return null;
  }
}

type PackageRow = {
  slug: string; title: string; summary: string | null; description: string | null; destination: string | null; travel_style: string | null;
  duration_days: number; duration_nights: number; price_from: number | null; currency: string; group_size_max: number | null; min_age: number | null;
  languages: string[] | null; highlights: string[] | null; itinerary: ItineraryDay[] | null; inclusions: string[] | null; exclusions: string[] | null;
  good_to_know: string[] | null; cover_url: string | null; gallery: string[] | null; is_sample?: boolean;
};
type CompanyRow = { name: string; logo_url: string | null; phone: string | null; email: string | null; whatsapp: string | null; website: string | null; licence_verified: boolean };

/** Build the document from a package row (saved or straight from the editing form) and its company. */
export async function buildDoc(p: PackageRow, c: CompanyRow, preparedFor: string | null): Promise<ItineraryDoc> {
  const gallery = Array.from(new Set((p.gallery ?? []).filter(Boolean))).filter((g) => g !== p.cover_url).slice(0, 3);
  const [cover, logo, ...photos] = await Promise.all([toJpeg(p.cover_url), toJpeg(c.logo_url, 300), ...gallery.map((g) => toJpeg(g, 900))]);
  const wa = whatsappFor(c.whatsapp, c.phone);
  return {
    title: tripTitle(p.title, c.name),
    summary: (p.summary ?? "").trim(),
    overview: overviewText(p.description, p.summary),
    destination: p.destination,
    duration: durationLabel(p.duration_days, p.duration_nights),
    style: p.travel_style,
    price: p.price_from != null ? formatKes(p.price_from, p.currency) : null,
    priceNote: p.price_from != null ? "per adult, from" : "Price on request",
    groupMax: p.group_size_max,
    minAge: p.min_age,
    languages: p.languages ?? [],
    highlights: (p.highlights ?? []).filter(Boolean).slice(0, 6),
    days: (p.itinerary ?? []).filter((d) => d && (d.title || d.text)).map((d, i) => ({ day: d.day || i + 1, title: dayTitle(d.title, d.day || i + 1), text: toPlain(d.text) })),
    inclusions: (p.inclusions ?? []).filter(Boolean),
    exclusions: (p.exclusions ?? []).filter(Boolean),
    goodToKnow: (p.good_to_know ?? []).filter(Boolean).slice(0, 8),
    cover,
    photos: photos.filter((x): x is Buffer => !!x),
    url: `${siteUrl()}/packages/${p.slug}`,
    company: { name: c.name, logo, phone: c.phone, email: c.email, whatsapp: wa ? `+${wa}` : null, website: c.website, licenceChecked: !!c.licence_verified },
    preparedFor,
    sample: !!p.is_sample,
  };
}
