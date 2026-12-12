import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { getCategories, getCountyStats } from "@/lib/queries";
import { autoLinkHtml, linkTargets, type LinkTarget } from "@/lib/autolink";
import { fillImageAlts, richHtml } from "@/lib/rich-text";

/** Link targets: directory categories, hubs, published guides and counties that have listings. Cached with the other public data. */
export const loadLinkTargets = cache(async (): Promise<LinkTarget[]> => {
  try {
    const [categories, counties, { data: posts }] = await Promise.all([
      getCategories(),
      getCountyStats(),
      createPublicClient().from("posts").select("slug, title, tags").eq("status", "published"),
    ]);
    return linkTargets({ categories, counties, posts: posts ?? [] });
  } catch {
    return [];
  }
});

/** Sanitise rich text and add automatic internal links. Pass the page's own address and name so it never links to itself. */
export async function linkedHtml(html: string | null | undefined, opts: { self: string; avoid?: (string | null | undefined)[]; exclude?: (string | null | undefined)[]; max?: number }) {
  const safe = richHtml(html);
  if (!safe) return safe;
  const title = (opts.avoid ?? []).find((x): x is string => !!x) ?? "Tour Companies in Kenya";
  return autoLinkHtml(fillImageAlts(safe, title), await loadLinkTargets(), {
    max: opts.max,
    exclude: [opts.self, ...(opts.exclude ?? [])].filter((x): x is string => !!x),
    avoid: (opts.avoid ?? []).filter((x): x is string => !!x),
  });
}
