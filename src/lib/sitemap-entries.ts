import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { SITEMAP_GROUPS, type SitemapGroup } from "@/lib/sitemap-groups";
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
    // A slow or busy database can fail one request: retry twice before giving up.
    let result = await fetchPage(from, from + size - 1);
    for (let i = 1; result.error && i <= 2; i++) {
      await new Promise((r) => setTimeout(r, 400 * i));
      result = await fetchPage(from, from + size - 1);
    }
    if (result.error) return { data: null, error: result.error };
    const batch = result.data ?? [];
    data.push(...batch);
    if (batch.length < size) return { data, error: null };
  }
}

export async function loadSitemapGroups(): Promise<Record<SitemapGroup, MetadataRoute.Sitemap>> {
  const base = siteUrl();
  const sb = createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const [companies, packages, hotels, vehicles, categories, pages, posts, counties, shop, shopCats] = await Promise.all([
    allRows((from, to) => sb.from("companies").select("slug, updated_at, cover_url, logo_url").eq("status", "approved").eq("is_sample", false).order("slug").range(from, to)),
    allRows((from, to) => sb.from("packages").select("slug, updated_at, cover_url, company:companies!inner(status)").eq("status", "published").eq("is_sample", false).eq("company.status", "approved").order("slug").range(from, to)),
    allRows((from, to) => sb.from("hotels").select("slug, updated_at, cover_url, company:companies!inner(status)").eq("status", "published").eq("is_sample", false).eq("company.status", "approved").order("slug").range(from, to)),
    allRows((from, to) => sb.from("vehicles").select("slug, updated_at, cover_url, company:companies!inner(status)").eq("status", "published").eq("is_sample", false).eq("company.status", "approved").order("slug").range(from, to)),
    sb.from("categories").select("slug"),
    allRows((from, to) => sb.from("pages").select("slug, updated_at, cover_url").eq("status", "published").order("slug").range(from, to)),
    allRows((from, to) => sb.from("posts").select("slug, updated_at, published_at, cover_url").eq("status", "published").order("slug").range(from, to)),
    sb.rpc("county_stats", { only_featured: false }),
    // Shop products are optional: a failure here never breaks the sitemap.
    sb.from("shop_products").select("slug, updated_at, image_url, gallery, category_id").eq("published", true).order("slug").limit(2000).then((r) => r, () => ({ data: null })),
    sb.from("shop_categories").select("id, slug, created_at").eq("published", true).order("sort").then((r) => r, () => ({ data: null })),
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

  const groups: Record<SitemapGroup, MetadataRoute.Sitemap> = {
    static: [
    { url: `${base}/`, changeFrequency: "daily", priority: 1, ...img("/brand/logo.webp") },
    { url: `${base}/group-safaris`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/hikes`, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/experts`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/contact-us`, changeFrequency: "yearly", priority: 0.4 },
    ...["/for-businesses", "/get-listed", "/pricing", "/partners", "/plan-safari"].map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly" as const, priority: 0.5 })),
    ],
    categories: [
    ...(categories.data ?? []).map((c) => ({ url: `${base}/${c.slug}-in-kenya`, changeFrequency: "weekly" as const, priority: 0.85 })),
    ],
    counties: [
    { url: `${base}/counties`, changeFrequency: "weekly", priority: 0.8 },
    ...cs.map((c) => ({ url: `${base}/counties/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.75, ...img(c.image_url) })),
    ],
    hotels: [
    { url: `${base}/hotels`, changeFrequency: "daily", priority: 0.9 },
    ...cs.filter((c) => c.hotels > 0).map((c) => ({ url: `${base}/hotels/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.75 })),
    ...rows(hotels).map((h) => ({ url: `${base}/hotels/${h.slug}`, lastModified: h.updated_at ?? undefined, changeFrequency: "weekly" as const, priority: 0.75, ...img(h.cover_url) })),
    ],
    "car-hire": [
    { url: `${base}/car-hire`, changeFrequency: "daily", priority: 0.9 },
    ...cs.filter((c) => c.vehicles > 0).map((c) => ({ url: `${base}/car-hire/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...rows(vehicles).map((v) => ({ url: `${base}/car-hire/${v.slug}`, lastModified: v.updated_at ?? undefined, changeFrequency: "weekly" as const, priority: 0.65, ...img(v.cover_url) })),
    ],
    packages: [
    { url: `${base}/packages`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/itineraries`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/itinerary-builder`, changeFrequency: "monthly", priority: 0.8 },
    ...cs.filter((c) => c.tours > 0).map((c) => ({ url: `${base}/packages/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.75 })),
    ...rows(packages).map((p) => ({ url: `${base}/packages/${p.slug}`, lastModified: p.updated_at ?? undefined, changeFrequency: "weekly" as const, priority: 0.8, ...img(p.cover_url) })),
    ],
    "top-100": [
    { url: `${base}/top-100-companies`, changeFrequency: "daily", priority: 0.8 },
    ...(categories.data ?? []).map((c) => ({ url: `${base}/top-100-${c.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...cs.filter((c) => c.companies > 0).map((c) => ({ url: `${base}${boardPath(`county:${c.slug}`)}`, changeFrequency: "daily" as const, priority: 0.5 })),
    ],
    pages: [
    ...(pages.data ?? []).filter((p) => p.slug !== "contact-us").map((p) => ({ url: `${base}/${p.slug}`, lastModified: p.updated_at, changeFrequency: "monthly" as const, priority: 0.5, ...img(p.cover_url) })),
    ],
    blog: [
    { url: `${base}/blog`, changeFrequency: "weekly", priority: 0.7 },
    ...(posts.data ?? []).map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updated_at ?? p.published_at, changeFrequency: "monthly" as const, priority: 0.65, ...img(p.cover_url) })),
    ],
    // Safari Shop: listing, category views, every published product with all its photos, and the policy page.
    shop: (shop.data ?? []).length ? [
    { url: `${base}/shop`, lastModified: ((shop.data ?? []) as { updated_at: string }[]).reduce((m, p) => (p.updated_at > m ? p.updated_at : m), ""), changeFrequency: "daily", priority: 0.8 },
    ...((shop.data ?? []) as { slug: string; updated_at: string; image_url: string | null; gallery: string[] | null }[]).map((p) => ({ url: `${base}/shop/${p.slug}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.7, ...img(p.image_url, ...(p.gallery ?? [])) })),
    { url: `${base}/shop/delivery-returns`, changeFrequency: "yearly", priority: 0.3 },
    ] : [],
    // Shop categories get their own sitemap, like product_cat-sitemap.xml on WooCommerce stores.
    "shop-categories": (shop.data ?? []).length ? ((shopCats.data ?? []) as { id: string; slug: string; created_at: string }[]).map((c) => {
      // A category page changes when one of its products changes.
      const newest = ((shop.data ?? []) as { category_id: string | null; updated_at: string }[]).filter((p) => p.category_id === c.id).reduce((m, p) => (p.updated_at > m ? p.updated_at : m), c.created_at);
      return { url: `${base}/shop?category=${c.slug}`, lastModified: newest, changeFrequency: "weekly" as const, priority: 0.6 };
    }) : [],
    companies: [
    { url: `${base}/companies`, changeFrequency: "daily", priority: 0.9 },
    ...(companies.data ?? []).map((c) => ({ url: `${base}/companies/${c.slug}`, lastModified: c.updated_at, changeFrequency: "weekly" as const, priority: 0.8, ...img(c.cover_url, c.logo_url) })),
    ],
  };
  // Ensure that a canonical URL occurs in only one child sitemap.
  const seen = new Set<string>();
  for (const group of SITEMAP_GROUPS) {
    groups[group] = groups[group].filter((entry) => {
      if (seen.has(entry.url)) return false;
      seen.add(entry.url);
      return true;
    });
  }
  return groups;
}

export const sitemapGroups = unstable_cache(loadSitemapGroups, ["sitemap-groups-v4"], { revalidate: 3600 });
