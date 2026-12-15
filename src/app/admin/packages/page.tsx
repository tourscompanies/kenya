import { AdminListings, type AdminListingRow } from "@/components/dashboard/admin-listings";
import { coverSrc } from "@/lib/cover";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { durationLabel, formatKes } from "@/lib/utils";

const PER = 30;

export default async function AdminList({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; company?: string; photo?: string; page?: string }> }) {
  await requirePerm("listings.moderate");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const t = (sp.q ?? "").replace(/[%_,()*]/g, " ").trim().slice(0, 80);
  const supabase = await createClient();
  let q = supabase.from("packages").select("id, slug, status, featured, cover_url, title, duration_days, duration_nights, price_from, currency, company:companies(id, name, status)", { count: "exact" }).order("updated_at", { ascending: false });
  if (t) q = q.ilike("title", `%${t}%`);
  if (sp.status === "published" || sp.status === "draft") q = q.eq("status", sp.status);
  if (sp.company && /^[0-9a-f-]{36}$/.test(sp.company)) q = q.eq("company_id", sp.company);
  if (sp.photo === "none") q = q.is("cover_url", null);
  if (sp.photo === "has") q = q.not("cover_url", "is", null);
  const { data, count } = await q.range((page - 1) * PER, page * PER - 1);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: AdminListingRow[] = ((data ?? []) as any[]).map((r) => ({
    id: r.id, slug: r.slug, name: r.title, status: r.status, cover_url: coverSrc(r.id, r.cover_url),
    sub: [durationLabel(r.duration_days, r.duration_nights), formatKes(r.price_from, r.currency)].join(" · "),
    company: r.company?.name ?? null, companyId: r.company?.id ?? null, companyLive: r.company?.status === "approved", featured: !!r.featured,
  }));
  return <AdminListings kind="packages" title="Packages" text="Edit, publish or remove any tour package." rows={rows} total={count ?? 0} page={page} perPage={PER} params={{ q: sp.q, status: sp.status, company: sp.company, photo: sp.photo }} publicBase="/packages" />;
}
