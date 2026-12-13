import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CountyCard } from "@/components/site/county-card";
import { PageHero } from "@/components/site/page-hero";
import { getCountyStats } from "@/lib/queries";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { plural, canonicalAlt } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tours by County in Kenya",
  description: "Explore all 47 counties of Kenya: tours, safari operators, hotels and car hire in Narok, Nairobi, Mombasa, Kwale, Kajiado and more.",
  alternates: canonicalAlt("/counties"),
};

export default async function CountiesPage() {
  const counties = await getCountyStats();
  const featured = counties.filter((c) => c.featured);
  const rest = counties.filter((c) => !c.featured).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <JsonLd data={[webPageLd("CollectionPage", "/counties", "Explore Kenya by county"), itemListLd("Explore Kenya by county", counties.map((c) => ({ url: `/counties/${c.slug}`, name: `${c.name} County`, image: c.image_url })))]} />
      <PageHero crumb={[{ label: "Counties" }]} title="Explore Kenya by county" text="All 47 counties, from the Maasai Mara in Narok to the beaches of Kwale. Find tours, companies, hotels and car hire in each." />
      <div className="wrap section-space">
        <h2 className="mb-5 text-2xl font-extrabold">Featured counties</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((c, i) => <CountyCard key={c.slug} c={c} i={i} />)}
        </div>
        <h2 className="mb-5 mt-12 text-2xl font-extrabold">All counties</h2>
        <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {rest.map((c) => (
            <li key={c.slug}>
              <Link href={`/counties/${c.slug}`} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold hover:border-brand hover:bg-brand-mint">
                {c.flag_url ? <Image src={c.flag_url} alt="" width={36} height={24} className="h-6 w-9 shrink-0 rounded object-cover ring-1 ring-line" /> : <span className="h-6 w-9 shrink-0 rounded bg-brand-mint" />}
                <span className="min-w-0 flex-1"><span className="block truncate">{c.name}</span>{c.capital && <span className="block text-[11px] font-normal text-muted">{c.capital}</span>}</span>
                <span className="text-xs font-normal text-muted">{plural(c.tours, "tour")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
