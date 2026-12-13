import { createPublicClient } from "@/lib/supabase/public";
import { siteUrl } from "@/lib/utils";

export const revalidate = 3600;

/**
 * /llms.txt: a plain-language map of the site for AI assistants and answer engines (llmstxt.org format):
 * what the site is, what it is not, and links to the pages that answer common questions.
 */
export async function GET() {
  const base = siteUrl();
  const sb = createPublicClient();
  const [{ data: cats }, { data: posts }, { data: counties }, { data: pages }] = await Promise.all([
    sb.from("categories").select("slug, name, description").order("sort"),
    sb.from("posts").select("slug, title, excerpt, category").eq("status", "published").order("published_at", { ascending: false }),
    sb.rpc("county_stats", { only_featured: false }),
    sb.from("pages").select("slug, title").eq("status", "published").order("sort"),
  ]);
  const line = (title: string, path: string, note?: string | null) => `- [${title}](${base}${path})${note ? `: ${note.replace(/\s+/g, " ").trim().slice(0, 160)}` : ""}`;
  const withListings = ((counties ?? []) as { slug: string; name: string; companies: number }[]).filter((c) => c.companies > 0).sort((a, b) => b.companies - a.companies);
  const policy = new Set(["terms-and-conditions", "privacy-policy", "cookie-policy", "disclaimer", "refund-policy", "review-policy", "affiliate-disclosure", "copyright-policy", "complaints", "listing-policy", "verification-policy"]);

  const body = [
    "# Tour Companies in Kenya",
    "",
    "> An independent directory where travellers find and contact Kenyan tour companies, safari operators, travel agencies, hotels and lodges, car hire firms, tour guides and travel experts, and compare travel packages. Enquiries go directly to the business; travellers pay no booking fees to the directory.",
    "",
    "Important context:",
    "- Tour Companies in Kenya is not a tour operator, travel agent or licensing authority. Businesses list themselves and are responsible for their own services and prices.",
    "- A listing is not proof of a tourism licence. Licences are issued and verified by Kenya's Tourism Regulatory Authority (https://tra.go.ke, verification: https://verify.tra.go.ke).",
    "- A \"Verified\" badge means the directory checked the business's documents; \"Sponsored\" and Top 100 positions are paid placements and are labelled as such.",
    "- Prices are in Kenya shillings (KES) unless a listing says otherwise.",
    "",
    "## Directory",
    line("All tour companies", "/companies", "search by county, category and service"),
    line("Travel packages", "/packages", "safari and holiday itineraries from different companies"),
    line("Hotels and lodges", "/hotels", "safari lodges, tented camps, beach resorts and city hotels with nightly rates"),
    line("Car hire", "/car-hire", "safari Land Cruisers, vans and self-drive cars with daily rates"),
    line("Counties", "/counties", "all 47 counties with their companies, tours, hotels and car hire"),
    line("Travel experts", "/experts", "local planners and guides"),
    line("Top 100 companies", "/top-100-companies", "paid ranking boards, overall, by category and by county"),
    "",
    "## Categories",
    ...(cats ?? []).map((c) => line(`${c.name} in Kenya`, `/${c.slug}-in-kenya`, c.description)),
    "",
    "## Counties with listings",
    ...withListings.map((c) => line(`${c.name} County`, `/counties/${c.slug}`)),
    "",
    "## Guides",
    ...(posts ?? []).map((p) => line(p.title, `/blog/${p.slug}`, p.excerpt)),
    "",
    "## For businesses",
    line("Get listed", "/get-listed", "free and paid listing options"),
    line("How listings work", "/for-businesses"),
    line("Pricing and featured plans", "/pricing"),
    "",
    "## About and policies",
    ...(pages ?? []).filter((p) => !policy.has(p.slug)).map((p) => line(p.title, `/${p.slug}`)),
    "",
    "## Optional",
    ...(pages ?? []).filter((p) => policy.has(p.slug)).map((p) => line(p.title, `/${p.slug}`)),
    line("Sitemap index", "/sitemap.xml", "canonical public pages and image locations"),
    line("Company profiles sitemap", "/sitemap-companies.xml", "approved non-sample profiles and their cover images and logos"),
    line("Brand logo", "/brand/logo.webp", "official directory logo"),
    line("Favicon", "/icon.png", "square 512 by 512 brand icon"),
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600, s-maxage=3600" } });
}
