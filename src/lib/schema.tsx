import { siteUrl } from "@/lib/utils";

/**
 * Schema.org helpers. Every page gets the site's Organization and WebSite (from the site layout) and a
 * BreadcrumbList (from the Breadcrumbs component); page types add their own (BlogPosting, TravelAgency, …),
 * pointing back to the organisation by @id so Google sees one connected graph.
 */
export const SITE_NAME = "Tour Companies in Kenya";
export const orgId = () => `${siteUrl()}/#organization`;
export const websiteId = () => `${siteUrl()}/#website`;
export const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${siteUrl()}${path.startsWith("/") ? "" : "/"}${path}`);

/** Return an absolute public image URL; never emit data URLs or empty strings. */
export function schemaImage(path?: string | null): string | undefined {
  if (!path || !/^(https?:\/\/|\/(?!\/))/i.test(path)) return undefined;
  try { const url = new URL(path, siteUrl()); return /^https?:$/.test(url.protocol) ? url.href : undefined; } catch { return undefined; }
}

export function organizationLd() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return {
    "@type": "Organization",
    "@id": orgId(),
    name: SITE_NAME,
    alternateName: "Tour Companies Kenya",
    url: `${siteUrl()}/`,
    logo: { "@type": "ImageObject", "@id": `${siteUrl()}/#logo`, url: abs("/brand/logo.webp"), contentUrl: abs("/brand/logo.webp"), width: 754, height: 282, caption: SITE_NAME },
    description: "An independent directory connecting travellers with tour companies, safari operators, travel agencies, hotels and car hire across Kenya.",
    areaServed: { "@type": "Country", name: "Kenya" },
    knowsLanguage: ["en-KE", "sw"],
    ...(email ? { email, contactPoint: { "@type": "ContactPoint", contactType: "customer support", email, areaServed: "KE", availableLanguage: ["English", "Swahili"] } } : {}),
  };
}

export function websiteLd() {
  return {
    "@type": "WebSite",
    "@id": websiteId(),
    url: `${siteUrl()}/`,
    name: SITE_NAME,
    inLanguage: "en-KE",
    publisher: { "@id": orgId() },
  };
}

export function breadcrumbLd(items: { href?: string; label: string }[]) {
  const list = [{ href: "/", label: "Home" }, ...items.filter((c, i) => !!c.href || i === items.length - 1)];
  return {
    "@type": "BreadcrumbList",
    itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, ...(c.href && i < list.length - 1 ? { item: abs(c.href) } : {}) })),
  };
}

/** A list of things on a listing page (first page only, up to 20). */
export function itemListLd(name: string, items: { url: string; name: string; image?: string | null }[]) {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: Math.min(items.length, 20),
    itemListElement: items.slice(0, 20).map((it, i) => ({ "@type": "ListItem", position: i + 1, url: abs(it.url), name: it.name, ...(schemaImage(it.image) ? { image: schemaImage(it.image) } : {}) })),
  };
}

/** A web page node: CollectionPage for listings, AboutPage, ContactPage, FAQPage or plain WebPage. */
export function webPageLd(type: "WebPage" | "CollectionPage" | "AboutPage" | "ContactPage" | "FAQPage", path: string, name: string, description?: string | null) {
  return {
    "@type": type,
    "@id": `${abs(path)}#webpage`,
    url: abs(path),
    name,
    ...(description ? { description } : {}),
    inLanguage: "en-KE",
    isPartOf: { "@id": websiteId() },
    publisher: { "@id": orgId() },
  };
}

/** Renders one or more schema nodes as a single JSON-LD script. */
export function JsonLd({ data }: { data: object | object[] }) {
  const nodes = Array.isArray(data) ? data : [data];
  const json = nodes.length === 1 ? { "@context": "https://schema.org", ...nodes[0] } : { "@context": "https://schema.org", "@graph": nodes };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json).replace(/</g, "\\u003c") }} />;
}
