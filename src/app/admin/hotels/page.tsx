import { AdminListings, type AdminListingRow } from "@/components/dashboard/admin-listings";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";


const PER = 30;

export default async function AdminList({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; company?: string; photo?: string; page?: string }> }) {
  await requirePerm("listings.moderate");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const t = (sp.q ?? "").replace(/[%_,()*]/g, " ").trim().slice(0, 80);
  const supabase = await createClient();
  let q = supabase.from("hotels").select("id, slug, status, featured, cover_url, name, hotel_type, star_rating, company:companies(id, name, status)", { count: "exact" }).order("updated_at", { ascending: false });
  if (t) q = q.ilike("name", `%${t}%`);
  if (sp.status === "published" || sp.status === "draft") q = q.eq("status", sp.status);
  if (sp.company && /^[0-9a-f-]{36}$/.test(sp.company)) q = q.eq("company_id", sp.company);
  if (sp.photo === "none") q = q.is("cover_url", null);
  if (sp.photo === "has") q = q.not("cover_url", "is", null);
  const { data, count } = await q.range((page - 1) * PER, page * PER - 1);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: AdminListingRow[] = ((data ?? []) as any[]).map((r) => ({
    id: r.id, slug: r.slug, name: r.name, status: r.status, cover_url: r.cover_url,
    sub: [r.hotel_type, r.star_rating ? `${r.star_rating}★` : null].filter(Boolean).join(" · "),
    company: r.company?.name ?? null, companyId: r.company?.id ?? null, companyLive: r.company?.status === "approved", featured: !!r.featured,
  }));
  return <AdminListings kind="hotels" title="Hotels & lodges" text="Edit any property, add photos, or unpublish listings that are wrong." rows={rows} total={count ?? 0} page={page} perPage={PER} params={{ q: sp.q, status: sp.status, company: sp.company, photo: sp.photo }} publicBase="/hotels" />;
}
