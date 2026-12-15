import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "@/lib/icons";
import { PageHero } from "@/components/site/page-hero";
import { BadgeFeatured } from "@/components/site/badge-featured";
import { canonicalAlt } from "@/lib/utils";

export const metadata: Metadata = { title: "Featured Partners", description: "Explore featured tourism business partners on Tour Companies in Kenya.", alternates: canonicalAlt("/featured-partners") };

/** Its own route (not the cached content-page route), because it reads ?page= from the address. */
export default async function FeaturedPartnersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const raw = Number((await searchParams).page ?? 1);
  const page = Number.isSafeInteger(raw) && raw > 0 ? Math.min(raw, 10000) : 1;
  return (
    <>
      <PageHero crumb={[{ href: "/partners", label: "Partners" }, { label: "Featured partners" }]} title="Featured partners" text="Businesses taking part in our reviewed website badge programme." />
      <section className="wrap section-space space-y-6">
        <BadgeFeatured page={page} directory />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-white p-5 ring-1 ring-sand-200">
          <p className="font-semibold">Want your company here? Add one of our website badges and request a featured month.</p>
          <Link href="/badge" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-bold text-white hover:bg-brand-800"><Sparkles className="size-4" /> Get a badge</Link>
        </div>
      </section>
    </>
  );
}
