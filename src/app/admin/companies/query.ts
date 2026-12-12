import type { createClient } from "@/lib/supabase/server";

export type RawCompany = {
  id: string; slug: string; name: string; email: string | null; phone: string | null; website: string | null;
  licence_number: string | null; licence_verified: boolean; featured: boolean; status: string; is_sample: boolean; created_at: string;
  category_ids: number[]; category: { name: string } | null; location: { name: string } | null; packages: { count: number }[];
  owner: { email: string | null; full_name: string | null } | null;
};

export type CompanyFilters = { status?: string; q?: string; category?: string; county?: string; flag?: string; sort?: string };

/** Shared by the table and the CSV export so both apply identical filters. */
export async function companyQuery(supabase: Awaited<ReturnType<typeof createClient>>, f: CompanyFilters) {
  const joins = [
    "category:categories(name, slug)",
    f.county ? "location:locations!inner(name, county:counties!inner(slug))" : "location:locations(name)",
  ];
  let q = supabase
    .from("companies")
    .select<string, RawCompany>(`id, slug, name, email, phone, website, licence_number, licence_verified, featured, status, is_sample, created_at, category_ids, ${joins.join(", ")}, packages(count), owner:profiles!companies_owner_id_fkey(email, full_name)`, { count: "exact" });
  if (f.status && ["pending", "approved", "rejected"].includes(f.status)) q = q.eq("status", f.status);
  if (f.category) {
    const { data: cat, error } = await supabase.from("categories").select("id").eq("slug", f.category).maybeSingle();
    if (error || !cat) q = q.contains("category_ids", [-1]);
    else q = q.contains("category_ids", [cat.id]);
  }
  if (f.county) q = q.eq("location.county.slug", f.county);
  if (f.q) {
    const t = f.q.replace(/[%_,()*]/g, " ").trim().slice(0, 80);
    if (t) q = q.or(`name.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%`);
  }
  if (f.flag === "featured") q = q.eq("featured", true);
  if (f.flag === "verified") q = q.eq("licence_verified", true);
  if (f.flag === "unverified") q = q.eq("licence_verified", false);
  if (f.flag === "unclaimed") q = q.is("owner_id", null);
  if (f.flag === "sample") q = q.eq("is_sample", true);
  return { query: f.sort === "name" ? q.order("name") : q.order("created_at", { ascending: f.sort === "oldest" }) };
}
