import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Clock } from "@/lib/icons";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { RichText } from "@/components/editor/rich-text";
import { readingMinutes, toPlain } from "@/lib/rich-text";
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
  return (
    <article className="pb-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbsLd).replace(/</g, "\\u003c") }} />
      <header className="wrap pt-8">
        <div className="mx-auto max-w-[820px] text-center">
          <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-brand"><ArrowLeft className="size-4" /> All articles</Link>
          {p.category && <p className="mt-5"><Link href={`/blog?cat=${encodeURIComponent(p.category)}`} className="rounded-full bg-brand-mint px-3 py-1 text-xs font-bold text-brand">{p.category}</Link></p>}
          <h1 className="mt-4 text-[clamp(30px,4.4vw,52px)] font-bold leading-[1.1] tracking-[-0.02em]">{p.title}</h1>
          {p.excerpt && <p className="mx-auto mt-4 max-w-[640px] text-lg text-muted">{p.excerpt}</p>}
          <p className="mt-4 flex items-center justify-center gap-3 text-sm text-muted">
            {p.published_at && <span>{formatDate(p.published_at)}</span>}
            <span className="flex items-center gap-1"><Clock className="size-3.5" /> {readingMinutes(p.content)} min read</span>
          </p>
        </div>
        {p.cover_url && (
          <div className="relative mx-auto mt-8 aspect-[16/8] max-w-[1100px] overflow-hidden rounded-[28px] shadow-[0_24px_50px_-30px_#0b2a1c99]">
            <Image src={p.cover_url} alt={p.title} fill priority sizes="(max-width:1140px) 100vw, 1100px" className="object-cover" />
          </div>
        )}
      </header>
      <div className="wrap">
        <RichText html={await linkedHtml(p.content, { self: `/blog/${p.slug}`, avoid: [p.title] })} className="mx-auto mt-10 max-w-[720px] text-[17px]" />
        {p.tags.length > 0 && (
          <div className="mx-auto mt-10 flex max-w-[720px] flex-wrap gap-2 border-t border-line pt-6">
            {p.tags.map((t) => <span key={t} className="rounded-full bg-[#f2f5f0] px-3 py-1 text-xs font-medium text-[#4f6554]">#{t}</span>)}
          </div>
        )}
        {!!more?.length && (
          <section className="mx-auto mt-14 max-w-[1100px]">
            <h2 className="mb-5 text-2xl font-bold">Keep reading</h2>
            <div className="grid gap-5 sm:grid-cols-3">
              {more.map((m) => (
                <Link key={m.slug} href={`/blog/${m.slug}`} className="group overflow-hidden rounded-[20px] bg-white ring-1 ring-[#e6ebe3]">
                  <div className="relative h-36 overflow-hidden bg-brand-mint">{m.cover_url && <Image src={m.cover_url} alt={m.title} fill sizes="33vw" className="object-cover transition duration-500 group-hover:scale-105" />}</div>
                  <p className="p-4 font-bold leading-snug group-hover:text-brand">{m.title}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}

/** Built on first visit, then served from cache (refreshed every 2 minutes or when edited). */
export function generateStaticParams() {
  return [];
}
