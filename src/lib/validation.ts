import type { Room } from "@/lib/types";
import { z } from "zod";

const phone = z
  .string()
  .trim()
  .max(40)
  .regex(/^[+\d][\d\s()-]{6,}$/, "Enter a valid phone number")
  .optional()
  .or(z.literal(""));

export const enquirySchema = z.object({
  companyId: z.uuid(),
  packageId: z.uuid().optional().or(z.literal("")),
  departureId: z.uuid().optional().or(z.literal("")),
  hotelId: z.uuid().optional().or(z.literal("")),
  vehicleId: z.uuid().optional().or(z.literal("")),
  kind: z.enum(["enquiry", "booking"]).optional(),
  adults: z.coerce.number().int().min(0).max(100).optional(),
  youths: z.coerce.number().int().min(0).max(100).optional(),
  children: z.coerce.number().int().min(0).max(100).optional(),
  extras: z.array(z.string().max(120)).max(20).optional(),
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.email("Enter a valid email address").max(200),
  phone,
  travellers: z.coerce.number().int().min(1, "At least one traveller").max(100),
  travelDate: z.string().optional().or(z.literal("")),
  message: z.string().trim().max(4000).optional().or(z.literal("")),
  // Honeypot: real people never fill this in
  website: z.string().max(0).optional().or(z.literal("")),
});
export type EnquiryInput = z.input<typeof enquirySchema>;

const list = z
  .string()
  .optional()
  .transform((v) => (v ?? "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 40));

const url = z.url("Enter a full web address starting with https://").optional().or(z.literal(""));
// Self-hosted company images use root-relative paths so they stay on our domain.
const companyImageUrl = z.union([
  url,
  z.string().regex(/^\/company-assets\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)$/i, "Choose a valid company image"),
]);

export const companySchema = z.object({
  name: z.string().trim().min(2, "Enter the company name").max(120),
  tagline: z.string().trim().max(160).optional().or(z.literal("")),
  description: z.string().trim().max(20000).optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive("Choose a category").max(32767),
  additionalCategoryIds: z.string().optional().default("").transform((v) => v ? v.split(",").map(Number) : []).pipe(z.array(z.number().int().positive().max(32767)).max(99)),
  locationId: z.coerce.number().int().positive("Choose a town").optional().or(z.literal("")),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  phone,
  whatsapp: phone,
  email: z.email("Enter a valid email address").optional().or(z.literal("")),
  website: url,
  licenceNumber: z.string().trim().max(80).optional().or(z.literal("")),
  services: list,
  destinations: list,
  logoUrl: companyImageUrl,
  coverUrl: companyImageUrl,
  lat: z.coerce.number().min(-5.5).max(5.5).optional().or(z.literal("")),
  lng: z.coerce.number().min(33.5).max(42.5).optional().or(z.literal("")),
});

export const packageSchema = z.object({
  title: z.string().trim().min(3, "Enter a title").max(140),
  summary: z.string().trim().max(300).optional().or(z.literal("")),
  description: z.string().trim().max(30000).optional().or(z.literal("")),
  destination: z.string().trim().max(120).optional().or(z.literal("")),
  locationId: z.coerce.number().int().positive().optional().or(z.literal("")),
  travelStyle: z.string().trim().max(60).optional().or(z.literal("")),
  tripType: z.enum(["private", "group_joining", "hike"]).default("private"),
  durationDays: z.coerce.number().int().min(1).max(60),
  durationNights: z.coerce.number().int().min(0).max(60),
  priceFrom: z.coerce.number().int().min(0).max(100_000_000).optional().or(z.literal("")),
  groupSizeMax: z.coerce.number().int().min(1).max(500).optional().or(z.literal("")),
  highlights: list,
  inclusions: list,
  exclusions: list,
  goodToKnow: list,
  suits: list,
  itinerary: list,
  itineraryJson: z.string().max(80000).optional().default(""),
  coverUrl: url,
  gallery: list,
  minAge: z.coerce.number().int().min(0).max(99).optional().or(z.literal("")),
  languages: list,
  videoUrl: url,
  youthPrice: z.coerce.number().int().min(0).optional().or(z.literal("")),
  childPrice: z.coerce.number().int().min(0).optional().or(z.literal("")),
  dealPrice: z.coerce.number().int().min(1).max(100_000_000).optional().or(z.literal("")),
  dealEnds: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  extras: list,
  faqs: list,
  itineraryTemplate: z.enum(["safari", "minimal", "journal", "luxury", "coastal", "corporate", "poster", "signature", "quick", "planner"]).default("safari"),
  itineraryPrimary: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().or(z.literal("")),
  itineraryAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().or(z.literal("")),
  // JSON of { cover, feature, days[] } photo choices, and route stops one per line. Both optional.
  itineraryImages: z.string().max(20000).optional().default(""),
  itineraryRoute: z.string().max(2000).optional().default(""),
  itineraryMap: z.enum(["kenya", "world"]).optional().or(z.literal("")),
  status: z.enum(["draft", "published"]),
});

export const departureSchema = z
  .object({
    startDate: z.iso.date("Choose a start date"),
    endDate: z.iso.date("Choose an end date"),
    seatsTotal: z.coerce.number().int().min(0).max(500),
    seatsLeft: z.coerce.number().int().min(0).max(500),
    price: z.coerce.number().int().min(0).optional().or(z.literal("")),
  })
  .refine((d) => d.endDate >= d.startDate, { message: "End date must be after the start date", path: ["endDate"] })
  .refine((d) => d.seatsLeft <= d.seatsTotal, { message: "Places left cannot exceed total places", path: ["seatsLeft"] });

export const authSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(72),
  fullName: z.string().trim().max(120).optional(),
});

/** "Title: text" lines → [{title, text}] */
export function parseSuits(lines: string[]) {
  return lines.map((l) => {
    const i = l.indexOf(":");
    return i > 0 ? { title: l.slice(0, i).trim(), text: l.slice(i + 1).trim() } : { title: l, text: "" };
  });
}
/** "Title: text" lines → [{day, title, text}] */
const DAY_MEALS = ["breakfast", "lunch", "dinner"] as const;
/** Days from the day-by-day editor (JSON). Empty days are dropped; up to 30 days. */
export function parseDays(json: string | undefined | null) {
  let raw: unknown;
  try { raw = JSON.parse(json || "[]"); } catch { return []; }
  if (!Array.isArray(raw)) return [];
  const clean = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
  const text = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, n) : "");
  return raw.slice(0, 30)
    .map((d) => {
      const o = (d ?? {}) as Record<string, unknown>;
      const meals = Array.isArray(o.meals) ? DAY_MEALS.filter((m) => (o.meals as unknown[]).includes(m)) : [];
      return { title: clean(o.title, 120), text: text(o.text, 2000), stay: clean(o.stay, 120) || null, meals };
    })
    .filter((d) => d.title || d.text)
    .map((d, i) => ({ day: i + 1, ...d, title: d.title || `Day ${i + 1}` }));
}

export function parseItinerary(lines: string[]) {
  return parseSuits(lines).map((s, i) => ({ day: i + 1, ...s }));
}

export const reviewSchema = z.object({
  packageId: z.uuid(),
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.email("Enter a valid email address").max(200),
  rating: z.coerce.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(120).optional().or(z.literal("")),
  body: z.string().trim().min(10, "Write at least a sentence").max(3000),
  photos: z.array(z.url().max(400)).max(3).optional(),
  website: z.string().max(0).optional().or(z.literal("")),
});
export type ReviewInput = z.input<typeof reviewSchema>;

export const hotelSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(140),
  hotelType: z.string().trim().min(2).max(40),
  starRating: z.coerce.number().int().min(1).max(5).optional().or(z.literal("")),
  summary: z.string().trim().max(300).optional().or(z.literal("")),
  description: z.string().trim().max(30000).optional().or(z.literal("")),
  locationId: z.coerce.number().int().positive("Choose a location"),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  priceFrom: z.coerce.number().int().min(0).optional().or(z.literal("")),
  amenities: list,
  rooms: z.string().max(60000).optional(),
  checkIn: z.string().trim().max(20).optional().or(z.literal("")),
  checkOut: z.string().trim().max(20).optional().or(z.literal("")),
  phone,
  whatsapp: phone,
  email: z.email().optional().or(z.literal("")),
  coverUrl: url,
  gallery: list,
  status: z.enum(["draft", "published"]),
});

export const vehicleSchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(140),
  vehicleType: z.string().trim().min(2).max(60),
  seats: z.coerce.number().int().min(1).max(80).optional().or(z.literal("")),
  transmission: z.enum(["Automatic", "Manual"]).optional().or(z.literal("")),
  fuel: z.string().trim().max(30).optional().or(z.literal("")),
  dailyRate: z.coerce.number().int().min(0).optional().or(z.literal("")),
  withDriver: z.coerce.boolean(),
  selfDrive: z.coerce.boolean(),
  popUpRoof: z.coerce.boolean(),
  features: list,
  description: z.string().trim().max(20000).optional().or(z.literal("")),
  locationId: z.coerce.number().int().positive("Choose a location"),
  coverUrl: url,
  gallery: list,
  status: z.enum(["draft", "published"]),
});

export const expertSchema = z.object({
  name: z.string().trim().min(2).max(120),
  title: z.string().trim().max(120).optional().or(z.literal("")),
  bio: z.string().trim().max(2000).optional().or(z.literal("")),
  photoUrl: url,
  countyId: z.coerce.number().int().positive().optional().or(z.literal("")),
  whatsapp: phone,
  phone,
  email: z.email().optional().or(z.literal("")),
  languages: list,
  specialties: list,
  popular: z.coerce.boolean(),
  active: z.coerce.boolean(),
  sort: z.coerce.number().int().min(0).max(10000).optional().or(z.literal("")),
});

export const partnerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  logoUrl: url,
  website: url,
  description: z.string().trim().max(600).optional().or(z.literal("")),
  kind: z.string().trim().max(40).optional().or(z.literal("")),
  active: z.coerce.boolean(),
  sort: z.coerce.number().int().min(0).max(10000).optional().or(z.literal("")),
});

export const bidSchema = z.object({
  scope: z.enum(["overall", "category", "county"]),
  scopeSlug: z.string().trim().max(80).optional().or(z.literal("")),
  amount: z.coerce.number().int().min(100, "The minimum bid is KSh 100").max(10_000_000),
});

/** "Name: price" or "Name: price: sleeps" lines → rooms */
const MEALS = new Set(["Room only", "Bed & breakfast", "Half board", "Full board", "All inclusive"]);
const int = (v: unknown, min: number, max: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= min && n <= max ? n : null; };
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Rooms come from the room editor as JSON; older forms sent "Name: price: sleeps" lines. Both are cleaned here. */
export function parseRooms(input: string | string[] | undefined): Room[] {
  let raw: unknown[] = [];
  const text = Array.isArray(input) ? input.join("\n") : (input ?? "").trim();
  if (text.startsWith("[")) {
    try { raw = JSON.parse(text); } catch { raw = []; }
  } else {
    raw = text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const [name, price, sleeps] = l.split(":").map((x) => x.trim());
      return { name, price: price?.replace(/\D/g, ""), sleeps: sleeps?.replace(/\D/g, "") };
    });
  }
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((r) => {
    if (!r || typeof r !== "object") return [];
    const o = r as Record<string, unknown>;
    const name = str(o.name, 80);
    if (!name || seen.has(name.toLowerCase())) return [];
    seen.add(name.toLowerCase());
    const room: Room = { name, price: int(o.price, 1, 10_000_000), sleeps: int(o.sleeps, 1, 50) };
    const beds = str(o.beds, 60); if (beds) room.beds = beds;
    const meal = str(o.meal_plan, 30); if (MEALS.has(meal)) room.meal_plan = meal;
    const units = int(o.units, 1, 999); if (units) room.units = units;
    const description = str(o.description, 600); if (description) room.description = description;
    const photos = Array.isArray(o.photos) ? o.photos.filter((u): u is string => typeof u === "string" && /^https:\/\/[^\s"'<>]+$/.test(u)).slice(0, 6) : [];
    if (photos.length) room.photos = photos;
    const amenities = Array.isArray(o.amenities) ? [...new Set(o.amenities.map((a) => str(a, 60)).filter(Boolean))].slice(0, 20) : [];
    if (amenities.length) room.amenities = amenities;
    return [room];
  }).slice(0, 30);
}
/** "Name: price: person|booking" lines → extras */
export function parseExtras(lines: string[]) {
  return lines
    .map((l) => {
      const [name, price, per] = l.split(":").map((x) => x.trim());
      return { name, price: Number((price ?? "").replace(/\D/g, "")) || 0, per: per?.toLowerCase().startsWith("b") ? "booking" : "person" };
    })
    .filter((e) => e.name);
}
/** "Question? Answer" pairs, one per line, split on the first "?" */
export function parseFaqs(lines: string[]) {
  return lines
    .map((l) => {
      const i = l.indexOf("?");
      return i > 0 ? { q: l.slice(0, i + 1).trim(), a: l.slice(i + 1).replace(/^\s*[:\-–]\s*/, "").trim() } : { q: l, a: "" };
    })
    .filter((f) => f.q);
}
