import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CACHED_LISTS } from "../lists";

export const revalidate = 120;
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(CACHED_LISTS).map((list) => ({ list }));
}

const NO_FILTERS = Promise.resolve({});

export async function generateMetadata({ params }: { params: Promise<{ list: string }> }): Promise<Metadata> {
  const e = CACHED_LISTS[(await params).list];
  return e ? e.meta({ searchParams: NO_FILTERS }) : {};
}

export default async function CachedList({ params }: { params: Promise<{ list: string }> }) {
  const e = CACHED_LISTS[(await params).list];
  if (!e) notFound();
  return e.page({ searchParams: NO_FILTERS });
}
