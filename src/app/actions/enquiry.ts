"use server";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { enquirySchema, type EnquiryInput } from "@/lib/validation";
import { sendEnquiryEmail } from "@/lib/email";
import { formatRange, siteUrl } from "@/lib/utils";

// Simple per-instance rate limit: 5 enquiries per IP per 10 minutes.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 5;
}

export type EnquiryResult = { ok: true; emailed: boolean } | { ok: false; error: string };

export async function submitEnquiry(input: EnquiryInput): Promise<EnquiryResult> {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const d = parsed.data;
  if (d.website) return { ok: true, emailed: false }; // bot

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (limited(ip)) return { ok: false, error: "You’ve sent several enquiries in a short time. Please wait a few minutes and try again." };

  const supabase = await createClient();
  const { data: company } = await supabase.from("companies").select("id, name, email, is_sample").eq("id", d.companyId).eq("status", "approved").single();
  if (!company) return { ok: false, error: "This company isn’t accepting enquiries right now." };
  if (company.is_sample) return { ok: false, error: "This is a sample listing, so enquiries aren’t sent anywhere. Try a real company listing." };

  let packageTitle: string | null = null;
  let departure: string | null = null;
  if (d.packageId) {
    const { data: pkg } = await supabase.from("packages").select("title, company_id").eq("id", d.packageId).single();
    if (!pkg || pkg.company_id !== company.id) return { ok: false, error: "That package is no longer available." };
    packageTitle = pkg.title;
  }
  if (d.departureId) {
    const { data: dep } = await supabase.from("departures").select("start_date, end_date, package_id").eq("id", d.departureId).single();
    if (!dep || dep.package_id !== d.packageId) return { ok: false, error: "That departure is no longer available." };
    departure = formatRange(dep.start_date, dep.end_date);
  }

  const { error } = await supabase.from("enquiries").insert({
    company_id: company.id,
    package_id: d.packageId || null,
    departure_id: d.departureId || null,
    name: d.name,
    email: d.email,
    phone: d.phone || null,
    travellers: d.travellers,
    travel_date: d.travelDate || null,
    message: d.message || null,
  });
  if (error) return { ok: false, error: "We couldn’t send your enquiry. Please try again." };

  const emailed = company.email
    ? await sendEnquiryEmail({
        to: company.email,
        companyName: company.name,
        packageTitle,
        departure,
        name: d.name,
        email: d.email,
        phone: d.phone || undefined,
        travellers: d.travellers,
        travelDate: d.travelDate || undefined,
        message: d.message || undefined,
        dashboardUrl: `${siteUrl()}/dashboard/enquiries`,
      })
    : false;
  return { ok: true, emailed };
}
