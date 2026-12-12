import type { Metadata } from "next";
import type { ReactNode } from "react";
import Companies, { generateMetadata as companiesMeta } from "../companies/page";
import Hotels, { generateMetadata as hotelsMeta } from "../hotels/page";
import Packages, { generateMetadata as packagesMeta } from "../packages/page";
import CarHire, { generateMetadata as carHireMeta } from "../car-hire/page";
import Blog, { generateMetadata as blogMeta } from "../blog/page";
import Experts, { generateMetadata as expertsMeta } from "../experts/page";

/**
 * Cached copies of the listing pages. A plain visit to /companies, /hotels, /hotels/kisumu and so on carries no
 * filters, so middleware serves it from here: the page is built once, kept for 2 minutes and refreshed in the
 * background, instead of being rebuilt on the server for every visitor. Filtered views still go to the live page.
 */
type SP = Promise<Record<string, string | undefined>>;
type Entry = { page: (p: { searchParams: SP }) => Promise<ReactNode>; meta: (p: { searchParams: SP }) => Promise<Metadata> | Metadata; counties?: boolean };

export const CACHED_LISTS: Record<string, Entry> = {
  companies: { page: Companies, meta: companiesMeta },
  hotels: { page: Hotels, meta: hotelsMeta, counties: true },
  packages: { page: Packages, meta: packagesMeta, counties: true },
  "car-hire": { page: CarHire, meta: carHireMeta, counties: true },
  blog: { page: Blog as Entry["page"], meta: blogMeta as Entry["meta"] },
  experts: { page: Experts as Entry["page"], meta: expertsMeta as Entry["meta"] },
};
