import { PageLinks } from "@/components/site/page-links";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/site/page-hero";
import { ExpertCard } from "@/components/site/expert-card";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { getCounties } from "@/lib/queries";
import type { Expert } from "@/lib/types";
import { JsonLd, webPageLd } from "@/lib/schema";
import { cn, contactHref, canonicalAlt } from "@/lib/utils";

export const revalidate = 120;

const PER = 12;
type SP = Promise<{ county?: string; page?: string }>;

function expertsHref(county?: string, page?: string) {
  const params = new URLSearchParams();
  if (county) params.set("county", county);
  if (Number(page) > 1) params.set("page", String(page));
  return params.size ? `/experts?${params}` : "/experts";
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { county, page: raw } = await searchParams;
  const page = Math.max(1, Math.floor(Number(raw)) || 1);
  const name = (await getCounties()).find((c) => c.slug === county)?.name;
  return {
    title: `Popular Travel Experts${name ? ` in ${name}` : " in Kenya"}${page > 1 ? ` (Page ${page})` : ""}`,
    description: "Talk to local travel experts, safari planners and guides across Kenya by WhatsApp, phone or email.",
    alternates: canonicalAlt(expertsHref(county, String(page))),
  };
}

export default async function ExpertsPage({ searchParams }: { searchParams: SP }) {
  const { county, page: raw } = await searchParams;
  const page = Math.max(1, Math.floor(Number(raw)) || 1);
  const supabase = await createClient();
  const counties = await getCounties();
  const cid = counties.find((c) => c.slug === county)?.id;
  let q = supabase.from("experts").select("*, county:counties(name, slug)", { count: "exact" }).order("popular", { ascending: false }).order("sort").order("name");
  if (cid) q = q.eq("county_id", cid);
  const { data, count } = await q.order("id").range((page - 1) * PER, page * PER - 1);
  const experts = (data ?? []) as Expert[];
  const { data: all } = await supabase.from("experts").select("county_id");
  const withExperts = new Set((all ?? []).map((e) => e.county_id));
  return (
    <>
      <JsonLd data={webPageLd("CollectionPage", "/experts", "Local travel experts in Kenya")} />
      <PageHero crumb={[{ label: "Experts" }]} title="Our popular experts" text="Local travel planners and guides who know their county. Message them on WhatsApp, call or email directly." />
      <div className="wrap py-10">
        <nav className="mb-7 flex flex-wrap gap-2" aria-label="Filter by county">
          <Link href="/experts" className={cn("rounded-full border px-4 py-1.5 text-sm font-bold", !county ? "border-brand bg-brand text-white" : "border-line bg-white")}>All counties</Link>
          {counties.filter((c) => withExperts.has(c.id)).map((c) => (
            <Link key={c.slug} href={`/experts?county=${c.slug}`} className={cn("rounded-full border px-4 py-1.5 text-sm font-bold", county === c.slug ? "border-brand bg-brand text-white" : "border-line bg-white")}>{c.name}</Link>
          ))}
        </nav>
        {experts.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{experts.map((e) => <ExpertCard key={e.id} e={e} />)}</div>
        ) : (
          <p className="rounded-2xl border border-line bg-white p-10 text-center text-sm text-muted">No experts listed here yet.</p>
        )}
        <PageLinks page={page} pages={Math.ceil((count ?? 0) / PER)} href={({ page }) => expertsHref(county, page)} />
        <div className="mt-12 rounded-2xl bg-brand-deep p-8 text-white md:flex md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold">Are you a travel expert?</h2>
            <p className="mt-1 text-[#cfe7e2]">Guides, safari planners and travel consultants can ask to be listed.</p>
          </div>
          <a href={contactHref("Expert listing")} className="mt-4 inline-flex h-11 items-center rounded-[9px] bg-accent px-5 text-sm font-bold text-white md:mt-0">Ask to be listed</a>
        </div>
      </div>
    </>
  );
}
