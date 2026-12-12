import { sitemapEntries } from "@/lib/sitemap-entries";
import { renderSitemap } from "@/lib/sitemap-xml";

export const revalidate = 3600;

export async function GET() {
  try {
    const entries = await sitemapEntries();
    return new Response(renderSitemap(entries), {
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    });
  } catch (error) {
    console.error("Sitemap generation failed", error instanceof Error ? error.message : "unknown");
    return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
  }
}
