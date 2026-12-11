import Link from "next/link";
import { ArrowRight, Building2, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/public";
import { getBadges } from "@/lib/badges";
import { PageHero } from "@/components/site/page-hero";
import { CompanyCard } from "@/components/site/company-card";
import { FeaturedListings } from "@/components/site/featured-listings";
import { SponsoredTop } from "@/components/site/sponsored-top";
import { CategoryIcon } from "@/components/site/icons";
import { categoryHref, siteUrl } from "@/lib/utils";
import type { CompanyResult } from "@/lib/types";

export type CategoryPage = { id: number; slug: string; name: string; description: string | null; icon: string; intro: string | null; meta_description: string | null };

const SHOW = 24;

/** Load a category from a "/{slug}-in-kenya" path. */
export async function loadCategoryPage(path: string): Promise<CategoryPage | null> {
  const m = /^([a-z0-9-]+)-in-kenya$/.exec(path);
  if (!m) return null;
  const { data } = await createPublicClient().from("categories").select("id, slug, name, description, icon, intro, meta_description").eq("slug", m[1]).maybeSingle();
  return data as CategoryPage | null;
}

export function categoryTitle(c: { name: string }) {
  return `${c.name} in Kenya`;
}

/** SEO landing page for one category, e.g. "Travel Agencies in Kenya". */
export async function CategoryLanding({ cat }: { cat: CategoryPage }) {
  const supabase = createPublicClient();
  const [{ data: list }, { data: inCat }, { data: allCats }] = await Promise.all([
    supabase.rpc("search_companies", { cat: cat.slug, lim: SHOW }),
    supabase.from("companies").select("cover_url, location:locations(county:counties(slug, name))").eq("status", "approved").eq("category_id", cat.id).limit(3000),
    supabase.from("categories").select("slug, name, icon").order("sort"),
  ]);
  const companies = (list ?? []) as CompanyResult[];
  const total = companies[0]?.total ?? 0;
  const badges = await getBadges(companies.map((c) => c.id));
  const counts = new Map<string, { name: string; n: number }>();
  let cover: string | null = null;
  for (const r of (inCat ?? []) as unknown as { cover_url: string | null; location: { county: { slug: string; name: string } | null } | null }[]) {
    if (!cover && r.cover_url?.includes("supabase.co")) cover = r.cover_url;
    const co = r.location?.county;
    if (co) counts.set(co.slug, { name: co.name, n: (counts.get(co.slug)?.n ?? 0) + 1 });
  }
  const counties = [...counts.entries()].sort((a, b) => b[1].n - a[1].n);
  const title = categoryTitle(cat);
  const lower = cat.name.toLowerCase();
  const paragraphs = (cat.intro ?? cat.description ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const faqs: [string, string][] = [
    [`How do I choose between ${lower} in Kenya?`, `Compare what each business offers, where it is based, and what its prices include. Send the same trip details to two or three of them so you can compare replies side by side.`],
    [`Is it free to contact ${lower} on this site?`, `Yes. Enquiries go straight to the business at no cost, and there are no booking fees. You agree prices and payment directly with the business you choose.`],
    [`How can I check that a business is licensed?`, `Ask for its current Tourism Regulatory Authority licence and confirm it with the TRA. A listing here is not proof of licensing; the blue Verified tick means we have checked the business’s documents.`],
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList", name: title, numberOfItems: total,
        itemListElement: companies.filter((c) => !c.is_sample).slice(0, 20).map((c, i) => ({ "@type": "ListItem", position: i + 1, url: `${siteUrl()}/companies/${c.slug}`, name: c.name })),
      },
      { "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: siteUrl() }, { "@type": "ListItem", position: 2, name: "Tour companies", item: `${siteUrl()}/companies` }, { "@type": "ListItem", position: 3, name: title }] },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero crumb={[{ href: "/companies", label: "Tour companies" }, { label: title }]} title={title} text={`${total.toLocaleString()} ${total === 1 ? "business" : "businesses"} listed${counties.length ? ` across ${counties.length} ${counties.length === 1 ? "county" : "counties"}` : ""}. ${cat.description ?? ""}`.trim()} image={cover}>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Link href={`/companies?cat=${cat.slug}`} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-brand shadow hover:bg-brand-mint">Search &amp; filter all {total} <ArrowRight className="size-4" /></Link>
          <Link href="/get-listed" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/40 px-5 text-sm font-bold text-white hover:bg-white/10">List your business free</Link>
        </div>
      </PageHero>

      <div className="wrap py-10">
        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <span className="eyebrow">About this category</span>
            <h2 className="mb-4 mt-2 text-[clamp(26px,2.6vw,34px)] font-extrabold">Finding {lower} in Kenya</h2>
            <div className="space-y-4 text-[15px] leading-relaxed text-[#46564b]">{paragraphs.map((p) => <p key={p.slice(0, 30)}>{p}</p>)}</div>
          </div>
          <div className="grid content-start gap-3">
            {[
              [Building2, `${total.toLocaleString()} businesses`, "Listed in this category"],
              [MapPin, `${counties.length} counties`, counties[0] ? `Most in ${counties[0][1].name}` : "Across Kenya"],
              [MessageCircle, "Free enquiries", "Straight to the business, no booking fees"],
              [ShieldCheck, "Check licences", "Ask for a valid TRA licence before booking"],
            ].map(([I, t, d]) => {
              const Icon = I as typeof Building2;
              return (
                <div key={t as string} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-[#e6ebe3]">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand"><Icon className="size-5" /></span>
                  <span><strong className="block text-sm">{t as string}</strong><small className="text-xs text-muted">{d as string}</small></span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="mt-12 space-y-8">
          <FeaturedListings category={cat.slug} categoryName={cat.name} hideEmpty />
          <SponsoredTop scope="category" slug={cat.slug} where={`in ${cat.name}`} />
        </div>

        <section className="mt-12" aria-labelledby="list-title">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 id="list-title" className="text-[clamp(26px,2.6vw,34px)] font-extrabold">{total > SHOW ? `Top ${SHOW} ${lower}` : `All ${lower}`}</h2>
            {total > SHOW && <Link href={`/companies?cat=${cat.slug}`} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">View all {total.toLocaleString()} <ArrowRight className="size-4" /></Link>}
          </div>
          {companies.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{companies.map((c) => <CompanyCard key={c.id} c={c} badges={badges.get(c.id)} icon={cat.icon} />)}</div>
          ) : (
            <div className="rounded-[22px] bg-white p-10 text-center ring-1 ring-[#e6ebe3]">
              <h3 className="text-xl font-bold">No {lower} listed yet</h3>
              <p className="mt-1 text-sm text-muted">Run one? Be the first to list your business here.</p>
              <Link href="/get-listed" className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white">List your business <ArrowRight className="size-4" /></Link>
            </div>
          )}
          {total > SHOW && (
            <div className="mt-8 text-center">
              <Link href={`/companies?cat=${cat.slug}`} className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white shadow-[0_10px_24px_-12px_#118743] hover:-translate-y-0.5">See all {total.toLocaleString()} {lower} <ArrowRight className="size-4" /></Link>
            </div>
          )}
        </section>

        {counties.length > 1 && (
          <section className="mt-14">
            <h2 className="mb-4 text-2xl font-extrabold">{cat.name} by county</h2>
            <div className="flex flex-wrap gap-2.5">
              {counties.slice(0, 24).map(([slug, { name, n }]) => (
                <Link key={slug} href={`/companies?cat=${cat.slug}&county=${slug}`} className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-[13px] font-semibold text-[#3d5748] hover:border-brand hover:bg-brand-mint">
                  <MapPin className="size-4 text-accent" /> {name} <span className="rounded-full bg-[#eef2ec] px-2 text-xs text-muted">{n}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mt-14 grid gap-6 lg:grid-cols-[.8fr_1.2fr] lg:gap-12">
          <div>
            <span className="eyebrow">Before you book</span>
            <h2 className="mt-2 text-3xl font-extrabold">Questions about {lower}</h2>
          </div>
          <div>
            {faqs.map(([q, a], i) => (
              <details key={q} open={i === 0} className="group border-b border-line py-4">
                <summary className="flex cursor-pointer list-none justify-between gap-4 font-bold after:text-xl after:leading-none after:text-[#65836c] after:content-['+'] group-open:after:content-['−']">{q}</summary>
                <p className="mt-2.5 text-sm text-muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <h2 className="mb-4 text-2xl font-extrabold">Other categories</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {(allCats ?? []).filter((c) => c.slug !== cat.slug).map((c) => (
              <Link key={c.slug} href={categoryHref(c.slug)} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-brand">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#eaf0e8] text-brand"><CategoryIcon name={c.icon} className="size-5" /></span>
                <strong className="text-sm leading-tight">{c.name} in Kenya</strong>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
