import BadgePage from "@/components/site/badge-programme";
import FeaturedPartnersPage from "@/components/site/featured-partners-page";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { PageHero } from "@/components/site/page-hero";
import { RichText } from "@/components/editor/rich-text";
import { toPlain } from "@/lib/rich-text";
import { categoryHref, formatDate, siteUrl, canonicalAlt } from "@/lib/utils";
import { linkedHtml } from "@/lib/linking";
import { JsonLd, webPageLd } from "@/lib/schema";
import { faqFromHtml } from "@/lib/rich-text";
import { CategoryLanding, categoryTitle, loadCategoryPage } from "@/components/site/category-landing";

export const revalidate = 120;

type Page = { slug: string; title: string; excerpt: string | null; content: string; cover_url: string | null; meta_title: string | null; meta_description: string | null; updated_at: string };

async function load(slug: string) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("pages").select("slug, title, excerpt, content, cover_url, meta_title, meta_description, updated_at").eq("slug", slug).eq("status", "published").maybeSingle();
  return data as Page | null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  if (slug === "badge") return { title: "Featured Partner Badge", description: "Add the Tour Companies in Kenya partner badge to your website and request one month of featured placement.", alternates: canonicalAlt(`${siteUrl()}/badge`) };
  if (slug === "featured-partners") return { title: "Featured Partners", description: "Explore featured tourism business partners on Tour Companies in Kenya.", alternates: canonicalAlt(`${siteUrl()}/featured-partners`) };
  const cat = await loadCategoryPage(slug);
  if (cat) {
    const title = `${categoryTitle(cat)}: compare and enquire free`;
    const description = cat.meta_description ?? `Find ${cat.name.toLowerCase()} in Kenya. Compare businesses and send free enquiries directly.`;
    return { title, description, alternates: canonicalAlt(`${siteUrl()}${categoryHref(cat.slug)}`), openGraph: { title, description } };
  }
  const p = await load(slug);
  if (!p) return { title: "Page not found" };
  const description = p.meta_description?.trim() || p.excerpt?.trim() || toPlain(p.content, 160) || p.title;
  return {
    title: p.meta_title?.trim() ? { absolute: p.meta_title } : p.title,
    description,
    alternates: canonicalAlt(`${siteUrl()}/${p.slug}`),
    openGraph: { title: p.meta_title ?? p.title, description, images: p.cover_url ? [p.cover_url] : undefined },
  };
}

/** AboutPage for About us, FAQPage (with its questions) when the page is written as "Question?" headings, otherwise WebPage. */
function pageLd(p: Page) {
  const faqs = faqFromHtml(p.content);
  const node = webPageLd(p.slug === "about-us" ? "AboutPage" : faqs.length >= 3 ? "FAQPage" : "WebPage", `/${p.slug}`, p.meta_title ?? p.title, p.meta_description ?? p.excerpt);
  return faqs.length >= 3 && p.slug !== "about-us"
    ? { ...node, mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }
    : { ...node, dateModified: p.updated_at };
}

/** Pages written in Admin → Pages (About us, Terms, Privacy and so on), and category landing pages (/{category}-in-kenya). */
export default async function ContentPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }) {
  const slug = (await params).slug;
  if (slug === "badge") return <BadgePage />;
  if (slug === "featured-partners") return <FeaturedPartnersPage searchParams={searchParams} />;
  const cat = await loadCategoryPage(slug);
  if (cat) return <CategoryLanding cat={cat} />;
  const p = await load(slug);
  if (!p) notFound();
  return (
    <>
      <JsonLd data={pageLd(p)} />
      <PageHero crumb={[{ label: p.title }]} title={p.title} text={p.excerpt ?? undefined} image={p.cover_url} />
      <article className="wrap py-10">
        <div className="mx-auto max-w-[780px] rounded-[24px] bg-white p-6 shadow-[0_10px_30px_-22px_#0b2a1c59] ring-1 ring-[#e6ebe3] md:p-10">
          <RichText html={await linkedHtml(p.content, { self: `/${p.slug}`, avoid: [p.title] })} className="text-base" />
          <p className="mt-10 border-t border-line pt-4 text-xs text-muted">Last updated {formatDate(p.updated_at)}</p>
        </div>
      </article>
    </>
  );
}

/** Built on first visit, then served from cache (refreshed every 2 minutes or when edited). */
export function generateStaticParams() {
  return [];
}
