import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Clock } from "@/lib/icons";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { ShareButtons } from "@/components/site/share-buttons";
import { ArticleReaderNav, type ArticleSection } from "@/components/site/article-reader-nav";
import { optimizeImages, readingMinutes, toPlain } from "@/lib/rich-text";
import { linkedHtml, loadLinkTargets } from "@/lib/linking";
import { SITE_NAME, breadcrumbLd, orgId, websiteId, schemaImage } from "@/lib/schema";
import { formatDate, siteUrl, canonicalAlt } from "@/lib/utils";

export const revalidate = 120;

type Post = { id: string; slug: string; title: string; excerpt: string | null; content: string; cover_url: string | null; category: string | null; tags: string[]; meta_title: string | null; meta_description: string | null; published_at: string | null; updated_at: string };

async function load(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("id, slug, title, excerpt, content, cover_url, category, tags, meta_title, meta_description, published_at, updated_at").eq("slug", slug).eq("status", "published").maybeSingle();
  return { supabase, post: data as Post | null };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { post: p } = await load((await params).slug);
  if (!p) return { title: "Post not found" };
  const description = p.meta_description?.trim() || p.excerpt?.trim() || toPlain(p.content, 160) || p.title;
  return {
    title: p.meta_title?.trim() ? { absolute: p.meta_title } : p.title,
    description,
    alternates: canonicalAlt(`${siteUrl()}/blog/${p.slug}`),
    openGraph: { type: "article", title: p.meta_title ?? p.title, description, images: p.cover_url ? [p.cover_url] : undefined, publishedTime: p.published_at ?? undefined },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase, post: p } = await load((await params).slug);
  if (!p) notFound();
  if (p.content) void loadLinkTargets(); // Overlap link lookup with related content.
  const { data: more } = await supabase.from("posts").select("slug, title, cover_url, published_at").eq("status", "published").neq("id", p.id).order("published_at", { ascending: false }).limit(3);
  const url = `${siteUrl()}/blog/${p.slug}`;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "BlogPosting", "@id": `${url}#article`, headline: p.title, description: p.meta_description ?? p.excerpt ?? toPlain(p.content, 160),
    image: schemaImage(p.cover_url) ?? `${siteUrl()}/opengraph-image.jpg`, datePublished: p.published_at ?? undefined, dateModified: p.updated_at, inLanguage: "en-KE",
    mainEntityOfPage: { "@type": "WebPage", "@id": url, isPartOf: { "@id": websiteId() } }, url,
    articleSection: p.category ?? undefined, keywords: p.tags?.length ? p.tags.join(", ") : undefined,
    wordCount: toPlain(p.content, 1_000_000).split(/\s+/).filter(Boolean).length,
    author: { "@type": "Organization", "@id": orgId(), name: SITE_NAME, url: `${siteUrl()}/about-us` },
    publisher: { "@id": orgId() },
    isPartOf: { "@id": websiteId() },
  };
  const crumbsLd = { "@context": "https://schema.org", ...breadcrumbLd([{ href: "/blog", label: "Guides" }, ...(p.category ? [{ href: `/blog?cat=${encodeURIComponent(p.category)}`, label: p.category }] : []), { label: p.title }]) };
  const { html, sections } = prepareSections(await linkedHtml(p.content, { self: `/blog/${p.slug}`, avoid: [p.title] }));
  const pinImage = schemaImage(p.cover_url);
  const pinHref = pinImage ? `https://www.pinterest.com/pin/create/button/?${new URLSearchParams({ url, media: pinImage, description: p.title })}` : null;
  return (
    <article className="bg-[#f4f2e9] pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbsLd).replace(/</g, "\\u003c") }} />
      <header className="wrap pt-5 md:pt-8">
        <Breadcrumbs mobileLabel="Travel guide" className="mb-5" items={[{ href: "/blog", label: "Guides" }, ...(p.category ? [{ href: `/blog?cat=${encodeURIComponent(p.category)}`, label: p.category }] : []), { label: p.title }]} />
        <div className="grid overflow-hidden rounded-[26px] border border-[#dedfd5] bg-white shadow-[0_12px_35px_-22px_#254b3655] md:rounded-[32px]">
          <div className={p.cover_url ? "grid md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]" : ""}>
            <div className="flex min-w-0 flex-col justify-center p-5 sm:p-8 lg:p-12">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                {p.category && <Link href={`/blog?cat=${encodeURIComponent(p.category)}`} className="rounded-full bg-brand-mint px-3 py-1.5 text-xs font-bold text-brand-deep">{p.category}</Link>}
                <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand">Kenya travel guide</span>
              </div>
              <h1 className="break-words font-serif text-[clamp(32px,4.3vw,62px)] font-bold leading-[1.06] tracking-[-0.035em] text-[#20382a]">{p.title}</h1>
              {p.excerpt && <p className="mt-4 max-w-[620px] text-base leading-relaxed text-[#526458] md:text-lg">{p.excerpt}</p>}
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-sm text-muted">
                <span className="font-bold text-brand-deep">Tour Companies in Kenya</span>
                {p.published_at && <time dateTime={p.published_at}>{formatDate(p.published_at)}</time>}
                <span className="inline-flex items-center gap-1.5"><Clock className="size-4 text-brand" /> {readingMinutes(p.content)} min read</span>
              </div>
            </div>
            {p.cover_url && <div className="relative min-h-[200px] overflow-hidden bg-brand-mint max-md:order-first md:min-h-[360px]">
              <div className="relative aspect-[16/9] md:absolute md:inset-0 md:aspect-auto">
                <Image src={p.cover_url} alt={p.title} fill priority sizes="(max-width:767px) 100vw, 48vw" className="object-cover" />
              </div>
            </div>}
          </div>
        </div>
      </header>
      <div className={sections.length ? "wrap mt-7 grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-10" : "wrap mt-7 max-w-[960px]"}>
        <ArticleReaderNav sections={sections} />
        <div className="min-w-0 rounded-[24px] border border-[#dedfd5] bg-white px-5 py-6 shadow-[0_8px_24px_-18px_#254b3644] sm:px-9 sm:py-9 lg:px-12">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <ShareButtons url={url} title={p.title} />
            {pinHref && <a href={pinHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full bg-[#b7192e] px-4 text-sm font-bold text-white hover:bg-[#981427]">Save to Pinterest</a>}
          </div>
          <div id="article-body" className="rich-text article-prose mx-auto max-w-[760px]" dangerouslySetInnerHTML={{ __html: html }} />
          {p.tags.length > 0 && <div className="mx-auto mt-8 flex max-w-[760px] flex-wrap gap-2 border-t border-line pt-5">
            {p.tags.map((t) => <span key={t} className="rounded-full bg-brand-mint px-3 py-1.5 text-xs font-semibold text-brand-deep">#{t}</span>)}
          </div>}
          <div className="mx-auto mt-8 max-w-[760px] rounded-2xl bg-[#254b36] p-5 text-white sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/75">Plan your trip</p>
            <h2 className="mt-2 text-2xl font-extrabold">Explore Kenya with a local operator</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/85">Compare safari packages and enquire directly with tour companies.</p>
            <Link href="/packages" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-brand-deep hover:bg-brand-mint">Browse packages <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </div>
      {!!more?.length && <section className="wrap mt-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-extrabold uppercase tracking-[0.15em] text-brand">Travel journal</p><h2 className="mt-1 font-serif text-3xl font-bold text-[#20382a]">Keep reading</h2></div>
          <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"><ArrowLeft className="size-4" /> All guides</Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((m) => <Link key={m.slug} href={`/blog/${m.slug}`} className="group overflow-hidden rounded-[22px] border border-line bg-white shadow-sm">
            <div className="relative aspect-[16/9] overflow-hidden bg-brand-mint">{m.cover_url && <Image src={m.cover_url} alt={m.title} fill sizes="(max-width:639px) 100vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />}</div>
            <div className="p-5"><p className="font-serif text-xl font-bold leading-snug text-[#20382a] group-hover:text-brand">{m.title}</p>
              {m.published_at && <p className="mt-3 text-xs text-muted">{formatDate(m.published_at)}</p>}</div>
          </Link>)}
        </div>
      </section>}
    </article>
  );
}

function prepareSections(content: string): { html: string; sections: ArticleSection[] } {
  const sections: ArticleSection[] = [];
  const html = content.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, (_match, level: string, attrs: string, inner: string) => {
    const title = toPlain(inner);
    if (!title) return _match;
    const id = `section-${sections.length + 1}`;
    sections.push({ id, title, level: Number(level) });
    return `<h${level}${attrs} id="${id}">${inner}</h${level}>`;
  });
  return { html: optimizeImages(html).replace(/<table>/g, '<div class="rt-table"><table>').replace(/<\/table>/g, "</table></div>"), sections };
}

/** Built on first visit, then served from cache (refreshed every 2 minutes or when edited). */
export function generateStaticParams() {
  return [];
}
