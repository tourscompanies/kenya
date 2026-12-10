"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { companySchema, departureSchema, packageSchema, parseItinerary, parseSuits } from "@/lib/validation";
import { slugify } from "@/lib/utils";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string[] | undefined> } | undefined;

const obj = (fd: FormData) => Object.fromEntries(Array.from(fd.keys()).map((k) => [k, fd.get(k)]));
const empty = <T,>(v: T | "" | undefined) => (v === "" || v === undefined ? null : v);

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

async function uniqueSlug(supabase: Awaited<ReturnType<typeof createClient>>, table: "companies" | "packages", base: string, ignoreId?: string) {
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
  const parsed = companySchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const { supabase, user } = await requireUser();
  const d = parsed.data;
  const { data: existing } = await supabase.from("companies").select("id, slug, name").eq("owner_id", user.id).maybeSingle();
  const row = {
    name: d.name,
    tagline: empty(d.tagline),
    description: empty(d.description),
    category_id: d.categoryId,
    location_id: d.locationId,
    address: empty(d.address),
    phone: empty(d.phone),
    whatsapp: empty(d.whatsapp),
    email: d.email,
    website: empty(d.website),
    licence_number: empty(d.licenceNumber),
    services: d.services,
    destinations: d.destinations,
    logo_url: empty(d.logoUrl),
    cover_url: empty(d.coverUrl),
    geom: d.lat !== "" && d.lng !== "" && d.lat != null && d.lng != null ? `SRID=4326;POINT(${d.lng} ${d.lat})` : null,
  };
  if (existing) {
    const { error } = await supabase.from("companies").update(row).eq("id", existing.id);
    if (error) return { message: "We couldn’t save your profile. Please try again." };
    revalidatePath(`/companies/${existing.slug}`);
  } else {
    const slug = await uniqueSlug(supabase, "companies", d.name);
    const { error } = await supabase.from("companies").insert({ ...row, slug, owner_id: user.id });
    if (error) return { message: "We couldn’t create your profile. Please try again." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: existing ? "Profile saved." : "Profile created. It will appear on the site once our team approves it." };
}

export async function savePackage(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = packageSchema.safeParse(obj(fd));
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const { supabase, user } = await requireUser();
  const { data: company } = await supabase.from("companies").select("id").eq("owner_id", user.id).maybeSingle();
  if (!company) return { message: "Create your company profile first." };
  const d = parsed.data;
  const id = String(fd.get("id") || "");
  const row = {
    title: d.title,
    summary: empty(d.summary),
    description: empty(d.description),
    destination: empty(d.destination),
    location_id: empty(d.locationId),
    travel_style: empty(d.travelStyle),
    duration_days: d.durationDays,
    duration_nights: d.durationNights,
    price_from: empty(d.priceFrom),
    group_size_max: empty(d.groupSizeMax),
    highlights: d.highlights,
    inclusions: d.inclusions,
    exclusions: d.exclusions,
    good_to_know: d.goodToKnow,
    suits: parseSuits(d.suits),
    itinerary: parseItinerary(d.itinerary),
    cover_url: empty(d.coverUrl),
    status: d.status,
  };
  if (id) {
    const { data, error } = await supabase.from("packages").update(row).eq("id", id).eq("company_id", company.id).select("slug").single();
    if (error || !data) return { message: "We couldn’t save this package." };
    revalidatePath(`/packages/${data.slug}`);
    revalidatePath("/dashboard/packages");
    return { ok: true, message: d.status === "published" ? "Saved and published." : "Saved as a draft." };
  }
  const slug = await uniqueSlug(supabase, "packages", d.title);
  const { data, error } = await supabase.from("packages").insert({ ...row, slug, company_id: company.id }).select("id").single();
  if (error || !data) return { message: "We couldn’t create this package." };
  revalidatePath("/dashboard/packages");
  redirect(`/dashboard/packages/${data.id}?created=1`);
}

export async function deletePackage(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("packages").delete().eq("id", String(fd.get("id")));
  revalidatePath("/dashboard/packages");
  redirect("/dashboard/packages");
}

export async function addDeparture(_: FormState, fd: FormData): Promise<FormState> {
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
  revalidatePath(`/dashboard/packages/${packageId}`);
  return { ok: true, message: "Departure added." };
}

export async function updateSeats(fd: FormData) {
  const { supabase } = await requireUser();
  const left = Math.max(0, Number(fd.get("seatsLeft")) || 0);
  await supabase.from("departures").update({ seats_left: left }).eq("id", String(fd.get("id")));
  revalidatePath(`/dashboard/packages/${fd.get("packageId")}`);
}

export async function deleteDeparture(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("departures").delete().eq("id", String(fd.get("id")));
  revalidatePath(`/dashboard/packages/${fd.get("packageId")}`);
}

export async function setEnquiryStatus(fd: FormData) {
  const { supabase } = await requireUser();
  const status = String(fd.get("status"));
  if (!["new", "replied", "closed"].includes(status)) return;
  await supabase.from("enquiries").update({ status }).eq("id", String(fd.get("id")));
  revalidatePath("/dashboard", "layout");
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const full_name = String(fd.get("fullName") ?? "").trim().slice(0, 120) || null;
  const phone = String(fd.get("phone") ?? "").trim().slice(0, 40) || null;
  const { error } = await supabase.from("profiles").update({ full_name, phone }).eq("id", user.id);
  revalidatePath("/dashboard", "layout");
  return error ? { message: "We couldn’t save your details." } : { ok: true, message: "Details saved." };
}
