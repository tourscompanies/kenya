export const SITEMAP_GROUPS = ["static", "pages", "blog", "counties", "categories", "companies", "packages", "hotels", "car-hire", "top-100", "shop"] as const;
export type SitemapGroup = typeof SITEMAP_GROUPS[number];
