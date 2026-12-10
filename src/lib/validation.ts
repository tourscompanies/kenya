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

export const companySchema = z.object({
  name: z.string().trim().min(2, "Enter the company name").max(120),
  tagline: z.string().trim().max(160).optional().or(z.literal("")),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive("Choose a category"),
  locationId: z.coerce.number().int().positive("Choose a town"),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  phone,
  whatsapp: phone,
  email: z.email("Enter a valid email address"),
  website: url,
  licenceNumber: z.string().trim().max(80).optional().or(z.literal("")),
  services: list,
  destinations: list,
  logoUrl: url,
  coverUrl: url,
  lat: z.coerce.number().min(-5.5).max(5.5).optional().or(z.literal("")),
  lng: z.coerce.number().min(33.5).max(42.5).optional().or(z.literal("")),
});

export const packageSchema = z.object({
  title: z.string().trim().min(3, "Enter a title").max(140),
  summary: z.string().trim().max(300).optional().or(z.literal("")),
  description: z.string().trim().max(8000).optional().or(z.literal("")),
  destination: z.string().trim().max(120).optional().or(z.literal("")),
  locationId: z.coerce.number().int().positive().optional().or(z.literal("")),
  travelStyle: z.string().trim().max(60).optional().or(z.literal("")),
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
  coverUrl: url,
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
export function parseItinerary(lines: string[]) {
  return parseSuits(lines).map((s, i) => ({ day: i + 1, ...s }));
}
