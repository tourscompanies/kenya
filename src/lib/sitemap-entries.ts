import type { MetadataRoute } from "next";
import { createClient as createSb } from "@supabase/supabase-js";
import { siteUrl } from "@/lib/utils";
import { boardPath } from "@/lib/board-url";


/**
 * Every indexable page, at its canonical address only (no filter or search addresses), with its main photo
 * for Google Images. Sample listings and drafts are left out.
 */
// Supabase limits the number of rows in one response. Fetch each stable page until exhausted.
async function allRows<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { code: string } | null }>) {
  const data: T[] = [];
  const size = 500;
  for (let from = 0; ; from += size) {
    const result = await fetchPage(from, from + size - 1);
    if (result.error) return { data: null, error: result.error };
    const batch = result.data ?? [];
    data.push(...batch);
    if (batch.length < size) return { data, error: null };
  }
}

export async function sitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const sb = createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const [companies, packages, hotels, vehicles, categories, pages, posts, counties] = await Promise.all([
    allRows((from, to) => sb.from("companies").select("slug, updated_at, cover_url, logo_url").eq("status", "approved").eq("is_sample", false).order("slug").range(from, to)),
    allRows((from, to) => sb.from("packages").select("slug, updated_at, cover_url, company:companies!inner(status)").eq("status", "published").eq("is_sample", false).eq("company.status", "approved").order("slug").range(from, to)),
    allRows((from, to) => sb.from("hotels").select("slug, updated_at, cover_url, company:companies!inner(status)").eq("status", "published").eq("is_sample", false).eq("company.status", "approved").order("slug").range(from, to)),
    allRows((from, to) => sb.from("vehicles").select("slug, updated_at, cover_url, company:companies!inner(status)").eq("status", "published").eq("is_sample", false).eq("company.status", "approved").order("slug").range(from, to)),
    sb.from("categories").select("slug"),
    allRows((from, to) => sb.from("pages").select("slug, updated_at, cover_url").eq("status", "published").order("slug").range(from, to)),
    allRows((from, to) => sb.from("posts").select("slug, updated_at, published_at, cover_url").eq("status", "published").order("slug").range(from, to)),
    sb.rpc("county_stats", { only_featured: false }),
  ]);
  type CS = { slug: string; image_url: string | null; tours: number; hotels: number; vehicles: number; companies: number };
  const cs = (counties.data ?? []) as CS[];
  for (const result of [companies, packages, hotels, vehicles, categories, pages, posts, counties]) {
    if (result.error) throw new Error(`Sitemap query failed: ${result.error.code}`);
  }
  const img = (...urls: (string | null | undefined)[]) => {
    const list = [...new Set(urls.flatMap((u) => {
      if (!u || (!/^https?:\/\//i.test(u) && !/^\/(?!\/)/.test(u))) return [];
      try { const url = new URL(u, base); return /^https?:$/.test(url.protocol) ? [url.href] : []; } catch { return []; }
    }))];
    return list.length ? { images: list } : {};
  };
  type Row = { slug: string; updated_at?: string | null; cover_url?: string | null };
  const rows = <T extends Row>(r: { data: T[] | null }) => r.data ?? [];

  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/companies`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/packages`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/hotels`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/car-hire`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/counties`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/experts`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/blog`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/top-100-companies`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/contact-us`, changeFrequency: "yearly", priority: 0.4 },
    ...["/for-businesses", "/get-listed", "/pricing", "/partners", "/plan-safari"].map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    // Category pages and their Top 100 boards
    ...(categories.data ?? []).map((c) => ({ url: `${base}/${c.slug}-in-kenya`, changeFrequency: "weekly" as const, priority: 0.85 })),
    ...(categories.data ?? []).map((c) => ({ url: `${base}/top-100-${c.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
    // Counties, and county lists only where there is something to list
    ...cs.map((c) => ({ url: `${base}/counties/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.75, ...img(c.image_url) })),
    ...cs.filter((c) => c.companies > 0).map((c) => ({ url: `${base}${boardPath(`county:${c.slug}`)}`, changeFrequency: "daily" as const, priority: 0.5 })),
    ...cs.filter((c) => c.hotels > 0).map((c) => ({ url: `${base}/hotels/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.75 })),
    ...cs.filter((c) => c.vehicles > 0).map((c) => ({ url: `${base}/car-hire/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...cs.filter((c) => c.tours > 0).map((c) => ({ url: `${base}/packages/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.75 })),
    // Content
    ...(pages.data ?? []).filter((p) => p.slug !== "contact-us").map((p) => ({ url: `${base}/${p.slug}`, lastModified: p.updated_at, changeFrequency: "monthly" as const, priority: 0.5, ...img(p.cover_url) })),
    ...(posts.data ?? []).map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updated_at ?? p.published_at, changeFrequency: "monthly" as const, priority: 0.65, ...img(p.cover_url) })),
    // Listings
    ...(companies.data ?? []).map((c) => ({ url: `${base}/companies/${c.slug}`, lastModified: c.updated_at, changeFrequency: "weekly" as const, priority: 0.8, ...img(c.cover_url, c.logo_url) })),
    ...rows(packages).map((p) => ({ url: `${base}/packages/${p.slug}`, lastModified: p.updated_at ?? undefined, changeFrequency: "weekly" as const, priority: 0.8, ...img(p.cover_url) })),
    ...rows(hotels).map((h) => ({ url: `${base}/hotels/${h.slug}`, lastModified: h.updated_at ?? undefined, changeFrequency: "weekly" as const, priority: 0.75, ...img(h.cover_url) })),
    ...rows(vehicles).map((v) => ({ url: `${base}/car-hire/${v.slug}`, lastModified: v.updated_at ?? undefined, changeFrequency: "weekly" as const, priority: 0.65, ...img(v.cover_url) })),
  ];
}
