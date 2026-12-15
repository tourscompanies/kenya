import { sitemapResponse } from "@/lib/sitemap-response";

export const revalidate = 3600;
export async function GET() {
  return sitemapResponse("shop-categories");
}
