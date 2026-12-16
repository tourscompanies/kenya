"use server";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { enquirySchema, reviewSchema, type EnquiryInput, type ReviewInput } from "@/lib/validation";
import { sendEnquiryEmails } from "@/lib/email";
import { randomUUID } from "node:crypto";
import { formatDate, formatKes, formatRange } from "@/lib/utils";
import type { Extra } from "@/lib/types";

// Simple per-instance rate limit: 5 submissions per IP per 10 minutes.
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 5;
}
async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export type EnquiryResult = { ok: true; emailed: boolean } | { ok: false; error: string };

export async function submitEnquiry(input: EnquiryInput): Promise<EnquiryResult> {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const d = parsed.data;
  if (d.website) return { ok: true, emailed: false }; // bot
  if (limited("enq:" + (await clientIp()))) return { ok: false, error: "You’ve sent several requests in a short time. Please wait a few minutes and try again." };

  const supabase = await createClient();
  const { data: company } = await supabase.from("companies").select("id, name, slug, email, is_sample").eq("id", d.companyId).eq("status", "approved").single();
  if (!company) return { ok: false, error: "This company isn’t accepting enquiries right now." };
  if (company.is_sample) return { ok: false, error: "This is a sample listing, so nothing is sent. Try a real listing." };

  let subject: string | null = null;
  let departure: string | null = null;
  let total: number | null = null;
  let extrasChosen: Extra[] = [];
  const lines: string[] = [];

  if (d.packageId) {
    const { data: pkg } = await supabase.from("packages").select("title, company_id, price_from, youth_price, child_price, extras, currency").eq("id", d.packageId).single();
    if (!pkg || pkg.company_id !== company.id) return { ok: false, error: "That package is no longer available." };
    subject = pkg.title;
    let adultPrice = pkg.price_from as number | null;
    if (d.departureId) {
      const { data: dep } = await supabase.from("departures").select("start_date, end_date, package_id, price, seats_left").eq("id", d.departureId).single();
      if (!dep || dep.package_id !== d.packageId) return { ok: false, error: "That departure is no longer available." };
      departure = formatRange(dep.start_date, dep.end_date);
      if (dep.price != null) adultPrice = dep.price;
    }
    if (d.kind === "booking") {
      const a = d.adults ?? 0, y = d.youths ?? 0, c = d.children ?? 0;
      if (a + y + c < 1) return { ok: false, error: "Add at least one traveller." };
      const available = ((pkg.extras ?? []) as Extra[]);
      extrasChosen = available.filter((e) => d.extras?.includes(e.name));
      if (adultPrice != null) {
        const people = a + y + c;
        total = a * adultPrice + y * (pkg.youth_price ?? adultPrice) + c * (pkg.child_price ?? adultPrice)
          + extrasChosen.reduce((s, e) => s + e.price * (e.per === "booking" ? 1 : people), 0);
      }
      lines.push(`Adults ${a} · Youths ${y} · Children ${c}`);
      if (extrasChosen.length) lines.push(`Extras: ${extrasChosen.map((e) => e.name).join(", ")}`);
      if (total != null) lines.push(`Estimated total: ${formatKes(total, pkg.currency)}`);
    }
  }
  if (d.hotelId) {
    const { data: h } = await supabase.from("hotels").select("name, company_id").eq("id", d.hotelId).single();
    if (!h || h.company_id !== company.id) return { ok: false, error: "That hotel is no longer available." };
    subject = h.name;
  }
  if (d.vehicleId) {
    const { data: v } = await supabase.from("vehicles").select("name, company_id").eq("id", d.vehicleId).single();
    if (!v || v.company_id !== company.id) return { ok: false, error: "That vehicle is no longer available." };
    subject = v.name;
  }

  const travellers = d.kind === "booking" ? Math.max(1, (d.adults ?? 0) + (d.youths ?? 0) + (d.children ?? 0)) : d.travellers;
  const message = [lines.join("\n"), d.message].filter(Boolean).join("\n\n");
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("enquiries").insert({
    customer_id: user?.id ?? null,
    company_id: company.id,
    package_id: d.packageId || null,
    departure_id: d.departureId || null,
    hotel_id: d.hotelId || null,
    vehicle_id: d.vehicleId || null,
    kind: d.kind ?? "enquiry",
    adults: d.kind === "booking" ? d.adults ?? 0 : null,
    youths: d.kind === "booking" ? d.youths ?? 0 : null,
    children: d.kind === "booking" ? d.children ?? 0 : null,
    extras: extrasChosen,
    total,
    name: d.name,
    email: d.email,
    phone: d.phone || null,
    travellers,
    travel_date: d.travelDate || null,
    message: message || null,
  });
  if (error) return { ok: false, error: "We couldn’t send your request. Please try again." };

  const emailed = await sendEnquiryEmails({
    e: {
      companyName: company.name,
      subject: subject ?? "General enquiry",
      isBooking: d.kind === "booking",
      departure,
      travelDate: d.travelDate ? formatDate(d.travelDate) : null,
      travellers,
      name: d.name,
      email: d.email,
      phone: d.phone || null,
      message: message || null,
    },
    companyEmail: company.email,
    companySlug: company.slug,
    signedIn: !!user,
    enquiryKey: randomUUID(),
  });
  return { ok: true, emailed };
}

export type ReviewResult = { ok: true } | { ok: false; error: string };

export async function submitReview(input: ReviewInput): Promise<ReviewResult> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data;
  if (d.website) return { ok: true };
  if (limited("rev:" + (await clientIp()))) return { ok: false, error: "Please wait a few minutes before posting another review." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  // Photos: only the reviewer's own uploads (signed in), from our storage.
  const mine = user ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${user.id}/` : null;
  const photos = mine ? (d.photos ?? []).filter((u) => u.startsWith(mine)).slice(0, 3) : [];
  const { error } = await supabase.from("reviews").insert({ user_id: user?.id ?? null, package_id: d.packageId, name: d.name, email: d.email, rating: d.rating, title: d.title || null, body: d.body, photos });
  return error ? { ok: false, error: "We couldn’t save your review. Please try again." } : { ok: true };
}
