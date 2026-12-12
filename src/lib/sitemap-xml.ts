import type { MetadataRoute } from "next";

/** XML text, not URL encoding: browsers and crawlers recover the original URL when parsing. */
export function escapeXml(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export function renderSitemap(entries: MetadataRoute.Sitemap): string {
  const output = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'];
  const seen = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.url)) continue;
    seen.add(entry.url);
    output.push("  <url>", "    <loc>" + escapeXml(entry.url) + "</loc>");
    if (entry.lastModified) {
      const d = new Date(entry.lastModified);
      if (Number.isFinite(d.getTime())) output.push("    <lastmod>" + d.toISOString() + "</lastmod>");
    }
    for (const image of entry.images ?? []) output.push("    <image:image><image:loc>" + escapeXml(image) + "</image:loc></image:image>");
    output.push("  </url>");
  }
  output.push("</urlset>");
  return output.join("\n") + "\n";
}

/** Lastmod in an index describes the child sitemap itself; omit it when no reliable timestamp exists. */
export function renderSitemapIndex(urls: string[]): string {
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls.map(url => "  <sitemap>\n    <loc>" + escapeXml(url) + "</loc>\n  </sitemap>"), "</sitemapindex>", ""].join("\n");
}
