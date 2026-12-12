import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COUNTY_SLUGS } from "@/lib/county-slugs";
import { CACHED_LISTS } from "../../lists";

export const revalidate = 120;
// No cookies or headers here: the page is the same for everyone, so it can be built once and cached
export const dynamic = "force-static";
export const dynamicParams = false;
// Every county list is built ahead of time: pages rewritten by middleware are only cached when they already exist
export function generateStaticParams() {
  return Object.entries(CACHED_LISTS).filter(([, e]) => e.counties).flatMap(([list]) => [...COUNTY_SLUGS].map((county) => ({ list, county })));
}

type P = { params: Promise<{ list: string; county: string }> };
const valid = (list: string, county: string) => !!CACHED_LISTS[list]?.counties && COUNTY_SLUGS.has(county);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { list, county } = await params;
  if (!valid(list, county)) return {};
  return CACHED_LISTS[list].meta({ searchParams: Promise.resolve({ county }) });
}

export default async function CachedCountyList({ params }: P) {
  const { list, county } = await params;
  if (!valid(list, county)) notFound();
  return CACHED_LISTS[list].page({ searchParams: Promise.resolve({ county }) });
}
