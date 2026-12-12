import type { MetadataRoute } from "next";
import { createClient as createSb } from "@supabase/supabase-js";
import { siteUrl } from "@/lib/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const sb = createSb(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const [companies, packages, categories, locations, pages, posts, counties] = await Promise.all([
    sb.from("companies").select("slug, updated_at").eq("status", "approved").eq("is_sample", false),
    sb.from("packages").select("slug, updated_at, company:companies!inner(status)").eq("status", "published").eq("is_sample", false).eq("company.status", "approved"),
    sb.from("categories").select("slug"),
    sb.from("locations").select("slug, kind"),
    sb.from("pages").select("slug, updated_at").eq("status", "published"),
    sb.from("posts").select("slug, updated_at").eq("status", "published"),
    sb.rpc("county_stats", { only_featured: false }),
  ]);
  type CS = { slug: string; tours: number; hotels: number; vehicles: number };
  const cs = (counties.data ?? []) as CS[];
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/companies`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/packages`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/for-businesses`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/hotels`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/car-hire`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    // County listing pages, only where there is something to list
    ...cs.filter((c) => c.hotels > 0).map((c) => ({ url: `${base}/hotels/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.75 })),
    ...cs.filter((c) => c.vehicles > 0).map((c) => ({ url: `${base}/car-hire/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...cs.filter((c) => c.tours > 0).map((c) => ({ url: `${base}/packages/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.75 })),
    ...(pages.data ?? []).map((p) => ({ url: `${base}/${p.slug}`, lastModified: p.updated_at, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...(posts.data ?? []).map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updated_at, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${base}/top-100-companies`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    ...(categories.data ?? []).map((c) => ({ url: `${base}/top-100-${c.slug}`, changeFrequency: "daily" as const, priority: 0.7 })),
    ...(categories.data ?? []).map((c) => ({ url: `${base}/${c.slug}-in-kenya`, changeFrequency: "weekly" as const, priority: 0.85 })),
    ...(locations.data ?? []).map((l) => ({ url: l.kind === "destination" ? `${base}/packages?loc=${l.slug}` : `${base}/companies?loc=${l.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...(companies.data ?? []).map((c) => ({ url: `${base}/companies/${c.slug}`, lastModified: c.updated_at, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...(packages.data ?? []).map((p) => ({ url: `${base}/packages/${p.slug}`, lastModified: p.updated_at, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
