"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { DAYS, LISTING_TYPES } from "@/lib/get-listed";
import { HOTEL_TYPES } from "@/lib/constants";
import { slugify } from "@/lib/utils";

const hhmm = z.string().regex(/^\d{2}:\d{2}$/);
const tags = z.array(z.string().trim().min(1).max(60)).max(40);
const schema = z.object({
  type: z.string(),
  name: z.string().trim().min(2, "Enter the business name.").max(120),
  tagline: z.string().trim().max(160),
  description: z.string().trim().max(5000),
  categorySlug: z.string().min(1, "Choose what kind of business you run."),
  additionalCategorySlugs: z.array(z.string().min(1).max(120)).max(99).optional().default([]),
  locationId: z.coerce.number().int().positive("Choose your town or area."),
  address: z.string().trim().max(240),
  phone: z.string().trim().min(7, "Enter a phone number.").max(30),
  whatsapp: z.string().trim().max(30),
  email: z.union([z.email("Enter a valid email address."), z.literal("")]),
  website: z.union([z.url("Enter the full website address, starting with https://"), z.literal("")]),
  services: tags, amenities: tags, destinations: tags,
  licenceNumber: z.string().trim().max(80),
  hours: z.record(z.string(), z.object({ open: hhmm, close: hhmm }).nullable()),
  hotelType: z.string(), stars: z.string(),
  confirm: z.literal(true, { message: "Confirm that you’re authorised to list this business." }),
});

export type ListingResult = { ok: true; slug: string } | { ok: false; error: string; needAuth?: boolean; hasCompany?: boolean };

export async function submitListing(input: unknown): Promise<ListingResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data;
  const t = LISTING_TYPES.find((x) => x.slug === d.type);
  if (!t) return { ok: false, error: "Choose a business type." };
  const allowed = t.category ? [t.category] : (t.categoryChoices ?? []).map((c) => c.slug);
  if (!allowed.includes(d.categorySlug)) return { ok: false, error: "Choose what kind of business you run." };
  for (const day of DAYS) {
    const h = d.hours[day];
    if (h && h.close <= h.open) return { ok: false, error: "Closing time must be after opening time." };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, needAuth: true, error: "Sign in or create a free account to submit. Your draft is saved on this device." };
  const { data: existing } = await supabase.from("companies").select("id").eq("owner_id", user.id).maybeSingle();
  if (existing) return { ok: false, hasCompany: true, error: "Your account already manages a business. You can edit it from your dashboard." };

  const slugs = [...new Set([d.categorySlug, ...d.additionalCategorySlugs])];
  const { data: catRows, error: categoryError } = await supabase.from("categories").select("id, slug").in("slug", slugs);
  const cat = catRows?.find((c) => c.slug === d.categorySlug);
  if (categoryError || !cat || catRows?.length !== slugs.length) return { ok: false, error: "Choose valid business categories." };
  const root = slugify(d.name) || "listing";
  let slug = root;
  for (let i = 0; i < 6; i++) {
    const { data: taken } = await supabase.from("companies").select("id").eq("slug", slug).maybeSingle();
    if (!taken) break;
    slug = `${root}-${Math.random().toString(36).slice(2, 6)}`;
  }
  const hours = Object.fromEntries(DAYS.map((day) => [day, d.hours[day] ?? null]));
  const { data: company, error } = await supabase.from("companies").insert({
    owner_id: user.id, slug, name: d.name, tagline: d.tagline || null, description: d.description || null,
    category_id: cat.id, additional_category_ids: (catRows ?? []).filter((c) => c.id !== cat.id).map((c) => c.id), location_id: d.locationId, address: d.address || null,
    phone: d.phone, whatsapp: d.whatsapp || null, email: d.email || null, website: d.website || null,
    services: d.services, destinations: t.destinations ? d.destinations : [], amenities: d.amenities,
    licence_number: d.licenceNumber || null, opening_hours: hours,
  }).select("id, slug").single();
  if (error || !company) return { ok: false, error: "We couldn’t save your listing. Please try again." };

  if (t.hotel) {
    const stars = Number(d.stars);
    await supabase.from("hotels").insert({
      company_id: company.id, slug: company.slug, name: d.name,
      hotel_type: HOTEL_TYPES.includes(d.hotelType) ? d.hotelType : "Hotel",
      star_rating: stars >= 1 && stars <= 5 ? stars : null,
      summary: d.tagline || null, description: d.description || null, location_id: d.locationId, address: d.address || null,
      phone: d.phone, whatsapp: d.whatsapp || null, email: d.email || null, amenities: d.amenities, status: "published",
    });
  }
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard", "layout");
  return { ok: true, slug: company.slug };
}
