import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { PageHero } from "@/components/site/page-hero";
import { RichText } from "@/components/editor/rich-text";
import { toPlain } from "@/lib/rich-text";
import { categoryHref, formatDate, siteUrl } from "@/lib/utils";
import { linkedHtml } from "@/lib/linking";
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
  const cat = await loadCategoryPage(slug);
  if (cat) {
    const title = `${categoryTitle(cat)}: compare and enquire free`;
    const description = cat.meta_description ?? `Find ${cat.name.toLowerCase()} in Kenya. Compare businesses and send free enquiries directly.`;
    return { title, description, alternates: { canonical: `${siteUrl()}${categoryHref(cat.slug)}` }, openGraph: { title, description } };
  }
  const p = await load(slug);
  if (!p) return { title: "Page not found" };
  const description = p.meta_description ?? p.excerpt ?? toPlain(p.content, 160);
  return {
    title: p.meta_title ?? p.title,
    description,
    alternates: { canonical: `${siteUrl()}/${p.slug}` },
    openGraph: { title: p.meta_title ?? p.title, description, images: p.cover_url ? [p.cover_url] : undefined },
  };
}

/** Pages written in Admin → Pages (About us, Terms, Privacy and so on), and category landing pages (/{category}-in-kenya). */
export default async function ContentPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const cat = await loadCategoryPage(slug);
  if (cat) return <CategoryLanding cat={cat} />;
  const p = await load(slug);
  if (!p) notFound();
  return (
    <>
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
