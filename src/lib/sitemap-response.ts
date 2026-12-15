import { sitemapGroups } from "@/lib/sitemap-entries";
import { SITEMAP_GROUPS, type SitemapGroup } from "@/lib/sitemap-groups";
import { newestLastmod, renderSitemap, renderSitemapIndex } from "@/lib/sitemap-xml";
import { siteUrl } from "@/lib/utils";

export async function sitemapResponse(group?: SitemapGroup) {
  try {
    const groups = await sitemapGroups();
    if (group && !groups[group].length) return new Response("No sitemap entries", { status: 404 });
    const xml = group ? renderSitemap(groups[group]) : renderSitemapIndex(SITEMAP_GROUPS.filter(g => groups[g].length).map(g => ({ url: `${siteUrl()}/sitemap-${g}.xml`, lastmod: newestLastmod(groups[g]) })));
    return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
  } catch (error) {
    console.error("Sitemap generation failed", error instanceof Error ? error.message : "unknown");
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
  }
}
