import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatKes(amount: number | null | undefined, currency = "KES") {
  if (amount == null) return "Price on request";
  const label = currency === "KES" ? "KSh" : currency;
  return `${label} ${new Intl.NumberFormat("en-KE").format(amount)}`;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function durationLabel(days: number, nights: number) {
  const d = `${days} ${days === 1 ? "day" : "days"}`;
  return nights > 0 ? `${d} · ${nights} ${nights === 1 ? "night" : "nights"}` : d;
}

const dateFmt = new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortFmt = new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "long", timeZone: "UTC" });

/** "2026-12-12" or a full timestamp ("2026-12-12T08:44:00+00:00") → "12 December 2026". */
export function formatDate(d: string) {
  return dateFmt.format(new Date(d.slice(0, 10) + "T00:00:00Z"));
}

export function formatRange(start: string, end: string) {
  const s = new Date(start + "T00:00:00Z");
  const e = new Date(end + "T00:00:00Z");
  if (start === end) return dateFmt.format(s);
  if (s.getUTCFullYear() === e.getUTCFullYear() && s.getUTCMonth() === e.getUTCMonth()) {
    return `${s.getUTCDate()}–${dateFmt.format(e)}`;
  }
  if (s.getUTCFullYear() === e.getUTCFullYear()) return `${shortFmt.format(s)} – ${dateFmt.format(e)}`;
  return `${dateFmt.format(s)} – ${dateFmt.format(e)}`;
}

export function siteUrl() {
  if (process.env.NODE_ENV === "production") return "https://www.tourcompaniesinkenya.co.ke";
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.tourcompaniesinkenya.co.ke").replace(/\/$/, "");
}

export function seatsLabel(left: number) {
  if (left <= 0) return "Sold out";
  if (left === 1) return "One place left";
  if (left <= 3) return `${["", "One", "Two", "Three"][left]} places left`;
  return `${left} places left`;
}

/** Normalises a Kenyan phone number for wa.me links: 0712 345 678 → 254712345678. */
export function waNumber(phone: string | null | undefined) {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = "254" + d.slice(1);
  if (d.length === 9 && /^[17]/.test(d)) d = "254" + d;
  return d.length >= 10 ? d : null;
}

export function waLink(phone: string | null | undefined, message: string) {
  const n = waNumber(phone) ?? waNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(message)}` : null;
}

export function plural(n: number, one: string, many = one + "s") {
  return `${n} ${n === 1 ? one : many}`;
}

/** Contact link for "get in touch" buttons: the site's email when configured, otherwise the business sign-up page. */
export const CONTACT_PHONE = "+254701374079";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "sales@tourcompaniesinkenya.co.ke";

export function contactHref(subject: string) {
  const email = CONTACT_EMAIL;
  return email ? `mailto:${email}?subject=${encodeURIComponent(subject)}` : "/for-businesses";
}

/** A WhatsApp number for a listing: its own WhatsApp, else its phone when that is a Kenyan mobile (07xx / 01xx). */
export function whatsappFor(whatsapp: string | null | undefined, phone: string | null | undefined) {
  const own = waNumber(whatsapp);
  if (own) return own;
  const p = waNumber(phone);
  return p && /^254[17]\d{8}$/.test(p) ? p : null;
}

/** Imported names are often in capitals ("FIG TREE CAMP"); show them in title case. Names already in mixed case are kept. */
export function niceName(name: string) {
  if (!name || name !== name.toUpperCase()) return name;
  return name.toLowerCase().replace(/(^|[\s(\-/&.])([a-z])/g, (_, p, ch) => p + ch.toUpperCase()).replace(/\b(Llc|Plc|Kws|Kicc|Tra)\b/gi, (m) => m.toUpperCase());
}

/** "Registered capacity: 60 rooms, 120 beds" in imported hotel descriptions. */
export function capacityFrom(text: string | null | undefined) {
  const m = (text ?? "").match(/(\d+)\s*rooms?\s*,\s*(\d+)\s*beds?/i);
  return m ? { rooms: Number(m[1]), beds: Number(m[2]) } : null;
}

/** Clean landing-page URL for a category, e.g. /travel-agencies-in-kenya. */
export function categoryHref(slug: string) {
  return `/${slug}-in-kenya`;
}

/**
 * Canonical address plus hreflang. The site has one language version per address (English for Kenya); the
 * Google-translated views use the same address, so they get no hreflang of their own. x-default points to it too.
 */
export function canonicalAlt(path: string) {
  return { canonical: path, languages: { "en-KE": path, "x-default": path } };
}

/** Package titles are often stored as "Trip name · Operator"; drop the operator when it is shown separately. */
export function tripTitle(title: string, company?: string | null) {
  if (!company) return title;
  const esc = company.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const cut = title.replace(new RegExp(`\\s*[·|–—-]\\s*${esc}\\s*$`, "i"), "").trim();
  return cut || title;
}
