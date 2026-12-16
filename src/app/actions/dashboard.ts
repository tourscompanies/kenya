"use server";
import { paystackReady } from "@/lib/paystack-key";
import { parseImages } from "@/lib/itinerary-html/data";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { companySchema, departureSchema, hotelSchema, packageSchema, parseExtras, parseDays, parseFaqs, parseItinerary, parseRooms, parseSuits, vehicleSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { cleanRich } from "@/lib/rich-text";
import { inPreview } from "@/lib/preview";
import { checkout } from "@/lib/paystack";
import { PROMO_WEEK_PRICE, SPONSOR_WEEK_PRICE } from "@/lib/plans";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string[] | undefined> } | undefined;

/** Photo choices for the itinerary, or null when everything is automatic. */
function imageChoices(raw: string | undefined) {
  const x = parseImages(raw ?? "");
  const keep = (u: string | null | undefined) => (u && !u.startsWith("blob:") ? u : null); // never store in-browser photos
  x.cover = keep(x.cover); x.feature = keep(x.feature);
  const days = (x.days ?? []).map((d) => keep(d));
  while (days.length && !days[days.length - 1]) days.pop();
  return x.cover || x.feature || days.length ? { cover: x.cover ?? null, feature: x.feature ?? null, days } : null;
}
/** Route stops typed by the company (one per line), or null for automatic. */
function routeStops(raw: string | undefined) {
  const stops = (raw ?? "").split(/\n/).map((x) => x.trim().slice(0, 90)).filter(Boolean).slice(0, 20);
  return stops.length ? stops : null;
}

const obj = (fd: FormData) => Object.fromEntries(Array.from(fd.keys()).map((k) => [k, fd.get(k)]));
const empty = <T,>(v: T | "" | undefined) => (v === "" || v === undefined ? null : v);

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

async function uniqueSlug(supabase: Awaited<ReturnType<typeof createClient>>, table: "companies" | "packages" | "hotels" | "vehicles", base: string, ignoreId?: string) {
  const root = slugify(base) || "listing";
  for (let i = 0; i < 6; i++) {
    const slug = i === 0 ? root : `${root}-${Math.random().toString(36).slice(2, 6)}`;
    let q = supabase.from(table).select("id").eq("slug", slug);
    if (ignoreId) q = q.neq("id", ignoreId);
    const { data } = await q.maybeSingle();
    if (!data) return slug;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export async function saveCompany(_: FormState, fd: FormData): Promise<FormState> {
  if (await inPreview()) return { message: "Preview mode is read-only: nothing is saved while you view another company’s dashboard." };
  const parsed = companySchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const { supabase, user } = await requireUser();
  const d = parsed.data;
  const admin = fd.get("adminMode") === "1";
  if (!admin && !d.email) return { errors: { email: ["Enter the email where enquiries should go."] }, message: "Check the highlighted fields." };
  if (admin && !(await hasPerm(supabase, "companies.manage"))) throw new Error("You don’t have permission to do that.");
  const adminId = String(fd.get("adminCompanyId") || "");
  const { data: existing } = admin
    ? adminId ? await supabase.from("companies").select("id, slug, name, cover_url").eq("id", adminId).maybeSingle() : { data: null }
    : await supabase.from("companies").select("id, slug, name, cover_url").eq("owner_id", user.id).maybeSingle();
  const row = {
    name: d.name,
    tagline: empty(d.tagline),
    description: cleanRich(d.description),
    category_id: d.categoryId,
    ...(fd.has("additionalCategoryIds") ? { additional_category_ids: [...new Set(d.additionalCategoryIds)].filter((id) => id !== d.categoryId) } : {}),
    location_id: empty(d.locationId),
    address: empty(d.address),
    phone: empty(d.phone),
    whatsapp: empty(d.whatsapp),
    email: empty(d.email),
    website: empty(d.website),
    licence_number: empty(d.licenceNumber),
    services: d.services,
    destinations: d.destinations,
    logo_url: empty(d.logoUrl),
    cover_url: empty(d.coverUrl),
    geom: d.lat !== "" && d.lng !== "" && d.lat != null && d.lng != null ? `SRID=4326;POINT(${d.lng} ${d.lat})` : null,
  };
  if (existing) {
    // A new photo from the owner or staff replaces an imported one, so its credit no longer applies.
    const coverChanged = (existing.cover_url ?? null) !== row.cover_url;
    const { error } = await supabase.from("companies").update(coverChanged ? { ...row, cover_source: null } : row).eq("id", existing.id);
    if (error) return { message: "We couldn’t save your profile. Please try again." };
    revalidateTag(PUBLIC_DATA);
    revalidatePath(`/companies/${existing.slug}`);
  } else {
    const slug = await uniqueSlug(supabase, "companies", d.name);
    if (admin) {
      // Added by staff: no owner yet (the business can claim it), live straight away.
      const { data: created, error } = await supabase.from("companies").insert({ ...row, slug, owner_id: null, status: "approved" }).select("id").single();
      if (error || !created) return { message: "We couldn’t create this company." };
      revalidateTag(PUBLIC_DATA);
      revalidatePath("/admin/companies");
      redirect(`/admin/companies/${created.id}?created=1`);
    }
    const { error } = await supabase.from("companies").insert({ ...row, slug, owner_id: user.id });
    if (error) return { message: "We couldn’t create your profile. Please try again." };
  }
  if (admin) {
    revalidateTag(PUBLIC_DATA);
    revalidatePath("/admin/companies");
    revalidatePath("/companies");
    return { ok: true, message: "Company saved." };
  }
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: existing ? "Profile saved." : "Profile created. It will appear on the site once our team approves it." };
}

export async function savePackage(_: FormState, fd: FormData): Promise<FormState> {
  if (await inPreview()) return { message: "Preview mode is read-only: nothing is saved while you view another company’s dashboard." };
  const parsed = packageSchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const { supabase, company, admin } = await targetCompany(fd);
  if (!company) return { message: admin ? "Choose the company this listing belongs to." : "Create your company profile first." };
  const base = admin ? "/admin/packages" : "/dashboard/company/packages";
  const d = parsed.data;
  if (d.status === "published") {
    const errors: Record<string, string[]> = {};
    if (!d.travelStyle) errors.travelStyle = ["Choose a travel style so travellers can filter your package."];
    if (!d.locationId) errors.locationId = ["Choose the main destination so your package appears under the correct county."];
    if (Object.keys(errors).length) return { errors, message: "Choose a travel style and destination before publishing. You can save an unfinished package as a draft." };
  }
  const deal = empty(d.dealPrice);
  const price = empty(d.priceFrom);
  if (deal != null && (price == null || deal >= price)) return { errors: { dealPrice: ["The deal price must be lower than the adult price."] }, message: "Check the highlighted fields." };
  const id = String(fd.get("id") || "");
  const row = {
    deal_price: deal,
    deal_ends: deal != null ? empty(d.dealEnds) : null,
    title: d.title,
    summary: empty(d.summary),
    description: cleanRich(d.description),
    destination: empty(d.destination),
    location_id: empty(d.locationId),
    travel_style: empty(d.travelStyle),
    trip_type: d.tripType,
    duration_days: d.durationDays,
    duration_nights: d.durationNights,
    price_from: empty(d.priceFrom),
    group_size_max: empty(d.groupSizeMax),
    highlights: d.highlights,
    inclusions: d.inclusions,
    exclusions: d.exclusions,
    good_to_know: d.goodToKnow,
    suits: parseSuits(d.suits),
    itinerary: d.itineraryJson ? parseDays(d.itineraryJson) : parseItinerary(d.itinerary),
    cover_url: empty(d.coverUrl),
    gallery: d.gallery,
    min_age: empty(d.minAge),
    languages: d.languages,
    video_url: empty(d.videoUrl),
    youth_price: empty(d.youthPrice),
    child_price: empty(d.childPrice),
    extras: parseExtras(d.extras),
    faqs: parseFaqs(d.faqs),
    itinerary_template: d.itineraryTemplate,
    itinerary_primary: d.itineraryPrimary || null,
    itinerary_accent: d.itineraryAccent || null,
    itinerary_images: imageChoices(d.itineraryImages),
    itinerary_route: routeStops(d.itineraryRoute),
    itinerary_map: d.itineraryMap || null,
    status: d.status,
  };
  if (id) {
    const q = admin ? supabase.from("packages").update({ ...row, company_id: company.id }).eq("id", id) : supabase.from("packages").update(row).eq("id", id).eq("company_id", company.id);
    const { data, error } = await q.select("slug").single();
    if (error || !data) return { message: "We couldn’t save this package." };
    revalidateTag(PUBLIC_DATA);
    revalidatePath(`/packages/${data.slug}`);
    revalidatePath(base);
    revalidatePath("/packages", "layout");
    revalidatePath("/group-safaris");
    revalidatePath("/hikes");
    return { ok: true, message: d.status === "published" ? "Saved and published." : "Saved as a draft." };
  }
  const slug = await uniqueSlug(supabase, "packages", d.title);
  const { data, error } = await supabase.from("packages").insert({ ...row, slug, company_id: company.id }).select("id").single();
  if (error || !data) return { message: "We couldn’t create this package." };
  revalidateTag(PUBLIC_DATA);
  revalidatePath(base);
  revalidatePath("/packages", "layout");
  redirect(`${base}/${data.id}?created=1`);
}

export async function deletePackage(fd: FormData) {
  if (await inPreview()) return;
  const { supabase } = await requireUser();
  const admin = fd.get("adminMode") === "1";
  if (admin && !(await hasPerm(supabase, "listings.moderate"))) throw new Error("You don’t have permission to do that.");
  await supabase.from("packages").delete().eq("id", String(fd.get("id")));
  const base = admin ? "/admin/packages" : "/dashboard/company/packages";
  revalidateTag(PUBLIC_DATA);
  revalidatePath(base);
  redirect(base);
}

export async function addDeparture(_: FormState, fd: FormData): Promise<FormState> {
  if (await inPreview()) return { message: "Preview mode is read-only: nothing is saved while you view another company’s dashboard." };
  const parsed = departureSchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: parsed.error.issues[0]?.message };
  const { supabase } = await requireUser();
  const d = parsed.data;
  const packageId = String(fd.get("packageId"));
  const { error } = await supabase.from("departures").insert({
    package_id: packageId,
    start_date: d.startDate,
    end_date: d.endDate,
    seats_total: d.seatsTotal,
    seats_left: d.seatsLeft,
    price: empty(d.price),
  });
  if (error) return { message: "We couldn’t add this departure." };
  revalidateTag(PUBLIC_DATA);
  revalidatePath(`/dashboard/company/packages/${packageId}`);
  return { ok: true, message: "Departure added." };
}

export async function updateSeats(fd: FormData) {
  if (await inPreview()) return;
  const { supabase } = await requireUser();
  const left = Math.max(0, Number(fd.get("seatsLeft")) || 0);
  await supabase.from("departures").update({ seats_left: left }).eq("id", String(fd.get("id")));
  revalidateTag(PUBLIC_DATA);
  revalidatePath(`/dashboard/company/packages/${fd.get("packageId")}`);
}

export async function deleteDeparture(fd: FormData) {
  if (await inPreview()) return;
  const { supabase } = await requireUser();
  await supabase.from("departures").delete().eq("id", String(fd.get("id")));
  revalidateTag(PUBLIC_DATA);
  revalidatePath(`/dashboard/company/packages/${fd.get("packageId")}`);
}

export async function setEnquiryStatus(fd: FormData) {
  if (await inPreview()) return;
  const { supabase } = await requireUser();
  const status = String(fd.get("status"));
  if (!["new", "replied", "closed"].includes(status)) return;
  await supabase.from("enquiries").update({ status }).eq("id", String(fd.get("id")));
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard", "layout");
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  if (await inPreview()) return { message: "Preview mode is read-only: nothing is saved while you view another company’s dashboard." };
  const { supabase, user } = await requireUser();
  const full_name = String(fd.get("fullName") ?? "").trim().slice(0, 120) || null;
  const phone = String(fd.get("phone") ?? "").trim().slice(0, 40) || null;
  const { error } = await supabase.from("profiles").update({ full_name, phone }).eq("id", user.id);
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/dashboard", "layout");
  return error ? { message: "We couldn’t save your details." } : { ok: true, message: "Details saved." };
}


async function hasPerm(supabase: Awaited<ReturnType<typeof createClient>>, perm: string) {
  const { data } = await supabase.rpc("my_permissions");
  return ((data ?? []) as { permission: string }[]).some((r) => r.permission === perm);
}

/**
 * The company a listing belongs to: the owner's own company, or (in Admin) the company picked in the form.
 * Staff need the permission on the server, and RLS checks again in the database.
 */
async function targetCompany(fd: FormData) {
  const { supabase, user } = await requireUser();
  const adminCo = String(fd.get("adminCompanyId") || "");
  if (fd.get("adminMode") === "1") {
    if (!(await hasPerm(supabase, "listings.moderate"))) throw new Error("You don’t have permission to do that.");
    return { supabase, company: adminCo ? { id: adminCo } : null, admin: true };
  }
  const { data: company } = await supabase.from("companies").select("id").eq("owner_id", user.id).maybeSingle();
  return { supabase, company, admin: false };
}


export async function saveHotel(_: FormState, fd: FormData): Promise<FormState> {
  if (await inPreview()) return { message: "Preview mode is read-only: nothing is saved while you view another company’s dashboard." };
  const parsed = hotelSchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const { supabase, company, admin } = await targetCompany(fd);
  if (!company) return { message: admin ? "Choose the company this listing belongs to." : "Create your company profile first." };
  const base = admin ? "/admin/hotels" : "/dashboard/company/hotels";
  const d = parsed.data;
  const id = String(fd.get("id") || "");
  const rooms = parseRooms(d.rooms);
  // No "from" price typed in? Use the cheapest room so price filters still work
  const roomPrices = rooms.map((r) => r.price).filter((p): p is number => p != null);
  const priceFrom = empty(d.priceFrom) ?? (roomPrices.length ? Math.min(...roomPrices) : null);
  const row = {
    name: d.name, hotel_type: d.hotelType, star_rating: empty(d.starRating), summary: empty(d.summary), description: cleanRich(d.description),
    location_id: d.locationId, address: empty(d.address), price_from: priceFrom, amenities: d.amenities, rooms,
    check_in: empty(d.checkIn), check_out: empty(d.checkOut), phone: empty(d.phone), whatsapp: empty(d.whatsapp), email: empty(d.email),
    cover_url: empty(d.coverUrl), gallery: d.gallery, status: d.status,
  };
  if (id) {
    const q = admin ? supabase.from("hotels").update({ ...row, company_id: company.id }).eq("id", id) : supabase.from("hotels").update(row).eq("id", id).eq("company_id", company.id);
    const { data, error } = await q.select("slug").single();
    if (error || !data) return { message: "We couldn’t save this property." };
    revalidateTag(PUBLIC_DATA);
    revalidatePath(`/hotels/${data.slug}`);
    revalidatePath(base);
    return { ok: true, message: d.status === "published" ? "Saved and published." : "Saved as a draft." };
  }
  const slug = await uniqueSlug(supabase, "hotels", d.name);
  const { data, error } = await supabase.from("hotels").insert({ ...row, slug, company_id: company.id }).select("id").single();
  if (error || !data) return { message: "We couldn’t create this property." };
  revalidateTag(PUBLIC_DATA);
  revalidatePath(base);
  redirect(`${base}/${data.id}?created=1`);
}

export async function saveVehicle(_: FormState, fd: FormData): Promise<FormState> {
  if (await inPreview()) return { message: "Preview mode is read-only: nothing is saved while you view another company’s dashboard." };
  const parsed = vehicleSchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const { supabase, company, admin } = await targetCompany(fd);
  if (!company) return { message: admin ? "Choose the company this listing belongs to." : "Create your company profile first." };
  const base = admin ? "/admin/vehicles" : "/dashboard/company/vehicles";
  const d = parsed.data;
  const id = String(fd.get("id") || "");
  const row = {
    name: d.name, vehicle_type: d.vehicleType, seats: empty(d.seats), transmission: empty(d.transmission), fuel: empty(d.fuel), daily_rate: empty(d.dailyRate),
    with_driver: d.withDriver, self_drive: d.selfDrive, pop_up_roof: d.popUpRoof, features: d.features, description: cleanRich(d.description),
    location_id: d.locationId, cover_url: empty(d.coverUrl), gallery: d.gallery, status: d.status,
  };
  if (id) {
    const q = admin ? supabase.from("vehicles").update({ ...row, company_id: company.id }).eq("id", id) : supabase.from("vehicles").update(row).eq("id", id).eq("company_id", company.id);
    const { data, error } = await q.select("slug").single();
    if (error || !data) return { message: "We couldn’t save this vehicle." };
    revalidateTag(PUBLIC_DATA);
    revalidatePath(`/car-hire/${data.slug}`);
    revalidatePath(base);
    return { ok: true, message: d.status === "published" ? "Saved and published." : "Saved as a draft." };
  }
  const slug = await uniqueSlug(supabase, "vehicles", d.name);
  const { data, error } = await supabase.from("vehicles").insert({ ...row, slug, company_id: company.id }).select("id").single();
  if (error || !data) return { message: "We couldn’t add this vehicle." };
  revalidateTag(PUBLIC_DATA);
  revalidatePath(base);
  redirect(`${base}/${data.id}?created=1`);
}

export async function deleteListing(fd: FormData) {
  if (await inPreview()) return;
  const { supabase } = await requireUser();
  const table = String(fd.get("table"));
  if (table !== "hotels" && table !== "vehicles") return;
  const admin = fd.get("adminMode") === "1";
  if (admin && !(await hasPerm(supabase, "listings.moderate"))) throw new Error("You don’t have permission to do that.");
  await supabase.from(table).delete().eq("id", String(fd.get("id")));
  const base = admin ? `/admin/${table}` : `/dashboard/company/${table}`;
  revalidateTag(PUBLIC_DATA);
  revalidatePath(base);
  revalidatePath(table === "hotels" ? "/hotels" : "/car-hire");
  redirect(base);
}

/** Owner asks to feature a departure (pinned first on /group-safaris or /hikes) for 1–8 weeks, then pays on Paystack. */
/** A company pays to show one of its tours in the Sponsored tours row on other package pages. */
export async function requestSponsorship(fd: FormData) {
  if (await inPreview()) return;
  const { supabase, user } = await requireUser();
  const weeks = Math.min(8, Math.max(1, Math.round(Number(fd.get("weeks")) || 1)));
  const packageId = String(fd.get("packageId") ?? "");
  const { data: company } = await supabase.from("companies").select("id").eq("owner_id", user.id).maybeSingle();
  if (!company) redirect("/dashboard/company");
  const { data: open } = await supabase.from("package_sponsorships").select("id").eq("package_id", packageId).in("status", ["pending", "active"]).limit(1).maybeSingle();
  if (open) redirect(`/dashboard/company/packages/${packageId}?sponsor=exists`);
  const { data: row, error } = await supabase.from("package_sponsorships")
    .insert({ company_id: company.id, package_id: packageId, weeks, amount: weeks * SPONSOR_WEEK_PRICE }).select("id, amount").single();
  if (error || !row) redirect(`/dashboard/company/packages/${packageId}?sponsor=failed`);
  if (paystackReady()) await checkout("sponsor", row.id, row.amount, user.email);
  redirect(`/dashboard/company/packages/${packageId}?sponsor=requested`);
}

export async function requestPromotion(fd: FormData) {
  if (await inPreview()) return;
  const { supabase, user } = await requireUser();
  const weeks = Math.min(8, Math.max(1, Math.round(Number(fd.get("weeks")) || 1)));
  const departureId = String(fd.get("departureId") ?? "");
  const packageId = String(fd.get("packageId") ?? "");
  const { data: company } = await supabase.from("companies").select("id").eq("owner_id", user.id).maybeSingle();
  if (!company) redirect("/dashboard/company");
  const { data: open } = await supabase.from("departure_promotions").select("id").eq("departure_id", departureId).in("status", ["pending", "active"]).limit(1).maybeSingle();
  if (open) redirect(`/dashboard/company/packages/${packageId}?promo=exists`);
  const { data: promo, error } = await supabase.from("departure_promotions")
    .insert({ company_id: company.id, departure_id: departureId, weeks, amount: weeks * PROMO_WEEK_PRICE }).select("id, amount").single();
  if (error || !promo) redirect(`/dashboard/company/packages/${packageId}?promo=failed`);
  if (paystackReady()) await checkout("promo", promo.id, promo.amount, user.email);
  redirect(`/dashboard/company/packages/${packageId}?promo=requested`);
}
