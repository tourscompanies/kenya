import { createClient } from "@/lib/supabase/server";

export type MyEnquiry = {
  id: string; kind: string; status: string; travel_date: string | null; travellers: number | null; total: number | null; message: string | null; created_at: string;
  company: { name: string; slug: string; phone: string | null; whatsapp: string | null; cover_url?: string | null } | null;
  package: { title: string; slug: string; currency: string; cover_url?: string | null } | null; hotel: { name: string; slug: string; cover_url?: string | null } | null; vehicle: { name: string; slug: string; cover_url?: string | null } | null;
};

export async function myEnquiries(userId: string, limit = 100) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("enquiries")
    .select("id, kind, status, travel_date, travellers, total, message, created_at, company:companies(name, slug, phone, whatsapp, cover_url), package:packages(title, slug, currency, cover_url), hotel:hotels(name, slug, cover_url), vehicle:vehicles(name, slug, cover_url)")
    .eq("customer_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as MyEnquiry[];
}

export type Saved = {
  id: number; created_at: string;
  package: { title: string; slug: string; price_from: number | null; currency: string; cover_url: string | null } | null;
  company: { name: string; slug: string; logo_url: string | null } | null;
  hotel: { name: string; slug: string; cover_url: string | null } | null;
  vehicle: { name: string; slug: string; cover_url: string | null } | null;
};

export async function mySaved(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("favourites")
    .select("id, created_at, package:packages(title, slug, price_from, currency, cover_url), company:companies(name, slug, logo_url), hotel:hotels(name, slug, cover_url), vehicle:vehicles(name, slug, cover_url)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return (data ?? []) as unknown as Saved[];
}
