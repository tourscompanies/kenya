import type { MetadataRoute } from "next";
import { loadSitemapGroups, sitemapGroups } from "@/lib/sitemap-entries";
import { SITEMAP_GROUPS, type SitemapGroup } from "@/lib/sitemap-groups";
import { newestLastmod, renderSitemap, renderSitemapIndex } from "@/lib/sitemap-xml";
import { siteUrl } from "@/lib/utils";

type Groups = Record<SitemapGroup, MetadataRoute.Sitemap>;
/** The last sitemap that built successfully on this server, served if a later build fails, so Google never sees an error. */
let lastGood: Groups | null = null;

async function load(): Promise<Groups | null> {
  try { return (lastGood = await sitemapGroups()); } catch {}
  // The cached build failed: try once more straight from the database, then fall back to the last good copy.
  try { return (lastGood = await loadSitemapGroups()); } catch (error) {
    console.error("Sitemap generation failed", error instanceof Error ? error.message : "unknown");
    return lastGood;
  }
}

const xmlHeaders = { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400" };

export async function sitemapResponse(group?: SitemapGroup) {
  const groups = await load();
  if (!groups) return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "120", "Cache-Control": "no-store" } });
  if (group && !groups[group].length) return new Response("No sitemap entries", { status: 404 });
  const xml = group ? renderSitemap(groups[group]) : renderSitemapIndex(SITEMAP_GROUPS.filter(g => groups[g].length).map(g => ({ url: `${siteUrl()}/sitemap-${g}.xml`, lastmod: newestLastmod(groups[g]) })));
  return new Response(xml, { headers: xmlHeaders });
}
