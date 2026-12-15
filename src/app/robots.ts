import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // The Safari Shop (/shop, its products, photos in /gear/ and the Merchant feed) is open to crawlers; cart and checkout are private steps.
      allow: ["/", "/shop", "/shop/", "/gear/", "/feeds/google-merchant.xml", "/llms.txt"],
      disallow: ["/dashboard", "/admin", "/login", "/signup", "/auth", "/api/", "/claim/", "/newsletter/", "/isr-cache/", "/shop/cart", "/shop/checkout"],
    },
    sitemap: [`${siteUrl()}/sitemap.xml`, `${siteUrl()}/sitemap-shop.xml`],
  };
}
