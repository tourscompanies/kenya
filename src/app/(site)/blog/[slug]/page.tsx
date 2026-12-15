import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Clock, Mail, Route, Sparkles, Tag } from "@/lib/icons";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { ShareButtons } from "@/components/site/share-buttons";
import { SocialIcon } from "@/components/site/social-icon";
import { ArticleReaderNav, type ArticleSection } from "@/components/site/article-reader-nav";
import { BlogSidebarTabs, type MiniPost } from "@/components/site/blog-sidebar-tabs";
import { optimizeImages, readingMinutes, toPlain } from "@/lib/rich-text";
import { linkedHtml, loadLinkTargets } from "@/lib/linking";
import { SITE_NAME, breadcrumbLd, orgId, websiteId, schemaImage } from "@/lib/schema";
import { cn, formatDate, siteUrl, canonicalAlt } from "@/lib/utils";

export const revalidate = 120;

type Post = { id: string; slug: string; title: string; excerpt: string | null; content: string; cover_url: string | null; category: string | null; tags: string[]; meta_title: string | null; meta_description: string | null; published_at: string | null; updated_at: string };
type Lite = MiniPost & { category: string | null; tags: string[] | null };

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
    openGraph: { type: "article", title: p.meta_title ?? p.title, description, images: p.cover_url ? [p.cover_url] : undefined, publishedTime: p.published_at ?? undefined, modifiedTime: p.updated_at },
  };
}

const catHref = (c: string) => `/blog?cat=${encodeURIComponent(c)}`;

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { supabase, post: p } = await load((await params).slug);
  if (!p) notFound();
  if (p.content) void loadLinkTargets(); // Overlap link lookup with the rest.

  // One light query feeds the sidebar, previous/next and related posts.
  const { data: allRows } = await supabase.from("posts").select("slug, title, cover_url, category, tags, published_at").eq("status", "published").order("published_at", { ascending: false }).limit(300);
  const all = (allRows ?? []) as Lite[];
  const idx = all.findIndex((x) => x.slug === p.slug);
  const newer = idx > 0 ? all[idx - 1] : null;
  const older = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
  const others = all.filter((x) => x.slug !== p.slug);
  const sameTopic = p.category ? others.filter((x) => x.category === p.category) : [];
  const related = [...sameTopic, ...others.filter((x) => x.category !== p.category)].slice(0, 3);
  const categories = Array.from(all.reduce((m, x) => {
    if (!x.category) return m;
    const c = m.get(x.category) ?? { name: x.category, count: 0, cover: x.cover_url };
    c.count++; if (!c.cover && x.cover_url) c.cover = x.cover_url;
    return m.set(x.category, c);
  }, new Map<string, { name: string; count: number; cover: string | null }>()).values()).sort((a, b) => b.count - a.count).slice(0, 6);
  const tagCount = new Map<string, number>();
  for (const x of all) for (const t of x.tags ?? []) tagCount.set(t, (tagCount.get(t) ?? 0) + 1);
  const tags = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([t]) => t);

  const url = `${siteUrl()}/blog/${p.slug}`;
  const minutes = readingMinutes(p.content);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "BlogPosting", "@id": `${url}#article`, headline: p.title, description: p.meta_description ?? p.excerpt ?? toPlain(p.content, 160),
    image: schemaImage(p.cover_url) ?? `${siteUrl()}/opengraph-image.jpg`, datePublished: p.published_at ?? undefined, dateModified: p.updated_at, inLanguage: "en-KE",
    mainEntityOfPage: { "@type": "WebPage", "@id": url, isPartOf: { "@id": websiteId() } }, url,
    articleSection: p.category ?? undefined, keywords: p.tags?.length ? p.tags.join(", ") : undefined,
    wordCount: toPlain(p.content, 1_000_000).split(/\s+/).filter(Boolean).length,
    timeRequired: `PT${minutes}M`,
    author: { "@type": "Organization", "@id": orgId(), name: SITE_NAME, url: `${siteUrl()}/about-us` },
    publisher: { "@id": orgId() },
    isPartOf: { "@id": websiteId() },
  };
  const crumbs = [{ href: "/blog", label: "Guides" }, ...(p.category ? [{ href: catHref(p.category), label: p.category }] : []), { label: p.title }];
  const crumbsLd = { "@context": "https://schema.org", ...breadcrumbLd(crumbs) };
  const { html, sections } = prepareSections(await linkedHtml(p.content, { self: `/blog/${p.slug}`, avoid: [p.title] }));
  const pinImage = schemaImage(p.cover_url);
  const share = [
    { n: "whatsapp", label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${p.title} ${url}`)}`, tint: "bg-[#e9f9ef]" },
    { n: "facebook", label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, tint: "bg-[#eaf1fe]" },
    { n: "x", label: "X", href: `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(p.title)}`, tint: "bg-[#f0f1f2]" },
    { n: "linkedin", label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, tint: "bg-[#e8f2fa]" },
    ...(pinImage ? [{ n: "pinterest", label: "Pinterest", href: `https://www.pinterest.com/pin/create/button/?${new URLSearchParams({ url, media: pinImage, description: p.title })}`, tint: "bg-[#fdecee]" }] : []),
  ];

  return (
    <article className="bg-sand pb-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbsLd).replace(/</g, "\\u003c") }} />

      <div className="wrap pt-4 md:pt-7">
        <Breadcrumbs className="mb-4 md:mb-6" items={crumbs} />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_350px] xl:gap-8">
          {/* ---------- Main column ---------- */}
          <div className="min-w-0 space-y-6">
            <div className="rounded-[28px] bg-white p-4 ring-1 ring-sand-200 sm:p-7 lg:p-9">
              <header>
                <div className="flex flex-wrap items-center gap-2">
                  {p.category && <Link href={catHref(p.category)} className="rounded-md bg-accent-500 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-white hover:bg-accent-600">{p.category}</Link>}
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-700">Kenya travel guide</span>
                </div>
                <h1 className="mt-3 break-words text-[clamp(28px,4vw,44px)] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#12211d]">{p.title}</h1>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13.5px] text-muted">
                  <span className="inline-flex items-center gap-2">
                    <span className="relative block size-8 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-sand-200"><Image src="/brand/logo.webp" alt="" fill sizes="32px" className="object-contain p-0.5" /></span>
                    By <Link href="/about-us" className="font-bold text-ink hover:text-brand-700">{SITE_NAME}</Link>
                  </span>
                  {p.published_at && <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4 text-brand-600" /><time dateTime={p.published_at}>{formatDate(p.published_at)}</time></span>}
                  <span className="inline-flex items-center gap-1.5"><Clock className="size-4 text-brand-600" /> {minutes} min read</span>
                  {p.updated_at && p.published_at && new Date(p.updated_at).getTime() - new Date(p.published_at).getTime() > 864e5 && (
                    <span className="inline-flex items-center gap-1.5"><Sparkles className="size-4 text-accent-500" /> Updated {formatDate(p.updated_at)}</span>
                  )}
                </div>
                {p.excerpt && <p className="mt-4 text-[17px] leading-relaxed text-[#4d5c56] md:text-lg">{p.excerpt}</p>}
              </header>

              {p.cover_url && (
                <figure className="relative mt-6 aspect-[16/10] overflow-hidden rounded-[22px] bg-brand-50 sm:aspect-[16/9]">
                  <Image src={p.cover_url} alt={p.title} fill priority sizes="(max-width:1023px) 100vw, 760px" className="object-cover" />
                </figure>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sand/70 px-4 py-3">
                <ShareButtons url={url} title={p.title} />
                {sections.length > 0 && <span className="hidden text-xs font-semibold text-muted sm:inline">{sections.length} sections · {minutes} min</span>}
              </div>

              <div className="mt-5"><ArticleReaderNav sections={sections} placement="mobile" /></div>

              <div id="article-body" className="rich-text article-prose mt-2" dangerouslySetInnerHTML={{ __html: html }} />

              <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-sand-200 pt-6">
                  <div className="flex flex-wrap gap-2">
                    {p.category && <Link href={catHref(p.category)} className="rounded-md bg-brand-600 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-white hover:bg-brand-700">{p.category}</Link>}
                    {p.tags.map((t) => <span key={t} className="rounded-md bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#4d5c56] ring-1 ring-sand-200">{t}</span>)}
                  </div>
                  <ShareButtons url={url} title={p.title} />
                </footer>
            </div>

            {/* Author */}
            <section className="flex flex-col gap-4 rounded-[24px] bg-white p-5 ring-1 ring-sand-200 sm:flex-row sm:items-center sm:p-6" aria-label="About the author">
              <span className="relative block size-20 shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-sand-200"><Image src="/brand/logo.webp" alt="" fill sizes="80px" className="object-contain p-2" /></span>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-accent-600">Written by</p>
                <h2 className="text-lg font-extrabold">{SITE_NAME} editorial team</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">Practical guides to travelling in Kenya and working in its tourism industry, from licensing and transport to choosing a trustworthy tour operator.</p>
                <Link href="/blog" className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-brand-50 px-4 text-sm font-bold text-brand-800 hover:bg-brand-100"><BookOpen className="size-4" /> View all guides</Link>
              </div>
            </section>

            {/* Previous / next */}
            {(older || newer) && (
              <nav className="grid gap-3 sm:grid-cols-2" aria-label="More guides">
                {older ? (
                  <Link href={`/blog/${older.slug}`} className="group rounded-[22px] bg-brand-50 p-5 ring-1 ring-brand-100 transition hover:bg-brand-100">
                    <span className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-700"><ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" /> Previous guide</span>
                    <span className="mt-2 line-clamp-2 block text-[17px] font-extrabold leading-snug text-ink">{older.title}</span>
                  </Link>
                ) : <span className="hidden sm:block" />}
                {newer && (
                  <Link href={`/blog/${newer.slug}`} className="group rounded-[22px] bg-[linear-gradient(135deg,#0d9482,#086157)] p-5 text-right text-white shadow-[0_14px_30px_-18px_#086157] transition hover:brightness-105">
                    <span className="flex items-center justify-end gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-white/80">Next guide <ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
                    <span className="mt-2 line-clamp-2 block text-[17px] font-extrabold leading-snug">{newer.title}</span>
                  </Link>
                )}
              </nav>
            )}
          </div>

          {/* ---------- Sidebar ---------- */}
          <aside className="min-w-0 space-y-6">
            {sections.length > 0 && <div className="hidden lg:block"><ArticleReaderNav sections={sections} placement="sidebar" /></div>}

            <section className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200" aria-labelledby="share-title">
              <h2 id="share-title" className="text-lg font-extrabold">Share this guide</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {share.map((s) => (
                  <li key={s.n}><a href={s.href} target="_blank" rel="noopener" className={cn("flex h-12 items-center gap-2.5 rounded-xl px-3 text-sm font-bold text-ink transition hover:-translate-y-0.5 hover:shadow-sm", s.tint)}><SocialIcon network={s.n} size={28} className="rounded-lg" /> {s.label}</a></li>
                ))}
                <li><a href={`mailto:?subject=${encodeURIComponent(p.title)}&body=${encodeURIComponent(url)}`} className="flex h-12 items-center gap-2.5 rounded-xl bg-accent-50 px-3 text-sm font-bold text-ink transition hover:-translate-y-0.5 hover:shadow-sm"><span className="grid size-7 place-items-center rounded-lg bg-accent-500 text-white"><Mail className="size-4" /></span> Email</a></li>
              </ul>
            </section>

            {categories.length > 0 && (
              <section className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200" aria-labelledby="cat-title">
                <h2 id="cat-title" className="text-lg font-extrabold">Categories</h2>
                <ul className="mt-3 space-y-2.5">
                  {categories.map((c) => (
                    <li key={c.name}>
                      <Link href={catHref(c.name)} className="group relative flex h-[68px] items-center justify-center overflow-hidden rounded-2xl bg-brand-700">
                        {c.cover && <Image src={c.cover} alt="" fill sizes="320px" className="object-cover opacity-70 transition duration-500 group-hover:scale-105" />}
                        <span className="absolute inset-0 bg-[linear-gradient(90deg,#064a42cc,#064a4266)]" />
                        <span className={cn("relative inline-flex max-w-[85%] items-center gap-2 rounded-xl bg-white py-1.5 pl-1.5 pr-3.5 text-sm font-bold text-ink shadow-sm", c.name === p.category && "ring-2 ring-accent-500")}>
                          <span className="grid h-7 min-w-7 place-items-center rounded-lg bg-accent-500 px-1.5 text-xs font-extrabold text-white">{c.count}</span>
                          <span className="truncate">{c.name}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <BlogSidebarTabs tabs={[{ label: "Latest", posts: others.slice(0, 4) }, { label: "Same topic", posts: sameTopic.slice(0, 4) }]} />

            {tags.length > 0 && (
              <section className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200" aria-labelledby="tag-title">
                <h2 id="tag-title" className="flex items-center gap-2 text-lg font-extrabold"><Tag className="size-4 text-brand-600" /> Tag cloud</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {tags.map((t) => <li key={t} className={cn("rounded-md px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide ring-1", p.tags.includes(t) ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-[#4d5c56] ring-sand-200")}>{t}</li>)}
                </ul>
              </section>
            )}

            <section className="overflow-hidden rounded-[24px] bg-[linear-gradient(145deg,#0d9482,#053a34)] p-6 text-white">
              <Route className="size-7 text-[#9ff0e0]" />
              <h2 className="mt-3 text-xl font-extrabold leading-snug">Plan your own Kenya trip</h2>
              <p className="mt-1.5 text-sm text-white/80">Build a day-by-day itinerary with a route map and download it as a free PDF.</p>
              <Link href="/itinerary-builder" className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-accent-500 px-5 text-sm font-bold text-white hover:bg-accent-600"><Sparkles className="size-4" /> Itinerary builder</Link>
              <Link href="/packages" className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-white/85 hover:text-white">or browse safari packages <ArrowRight className="size-4" /></Link>
            </section>
          </aside>
        </div>

        {/* ---------- Related ---------- */}
        {related.length > 0 && (
          <section className="mt-12" aria-labelledby="related-title">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <h2 id="related-title" className="relative text-[clamp(24px,3vw,32px)] font-extrabold tracking-tight">
                <span aria-hidden className="absolute -left-2 -top-1 -z-0 size-10 rounded-full bg-accent-100" />
                <span className="relative">Related <span className="text-accent-500">guides</span></span>
              </h2>
              <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline">All guides <ArrowRight className="size-4" /></Link>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((m) => (
                <li key={m.slug}>
                  <Link href={`/blog/${m.slug}`} className="group block h-full overflow-hidden rounded-[22px] bg-white p-2 ring-1 ring-sand-200 transition hover:shadow-[0_16px_34px_-22px_#064a4266]">
                    <span className="relative block aspect-[16/10] overflow-hidden rounded-2xl bg-brand-50">
                      {m.cover_url ? <Image src={m.cover_url} alt="" fill sizes="(max-width:639px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" /> : (
                        <span aria-hidden className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_75%_20%,#ef430033,transparent_45%),linear-gradient(140deg,#0d9482,#064a42)]">
                          <BookOpen className="size-10 text-white/35" />
                        </span>
                      )}
                      {m.category && <span className="absolute left-2.5 top-2.5 rounded-md bg-accent-500 px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide text-white">{m.category}</span>}
                    </span>
                    <span className="block px-2.5 pb-2.5 pt-3">
                      <span className="line-clamp-2 text-[17px] font-extrabold leading-snug text-ink group-hover:text-brand-700">{m.title}</span>
                      {m.published_at && <span className="mt-2 flex items-center gap-1.5 text-xs text-muted"><CalendarDays className="size-3.5" /> {formatDate(m.published_at)}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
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
