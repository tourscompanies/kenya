import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Clock } from "@/lib/icons";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { PageHero } from "@/components/site/page-hero";
import { PageLinks } from "@/components/site/page-links";
import { readingMinutes, toPlain } from "@/lib/rich-text";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { cn, formatDate, canonicalAlt } from "@/lib/utils";

export const revalidate = 120;

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ cat?: string; page?: string }> }): Promise<Metadata> {
  const sp = await searchParams;
  const page = Number(sp.page) > 1 ? Number(sp.page) : 1;
  const q = new URLSearchParams(Object.entries({ cat: sp.cat, page: page > 1 ? String(page) : undefined }).filter(([, v]) => v) as [string, string][]);
  return {
    title: `${sp.cat ? `${sp.cat}: Kenya travel guides and safari tips` : "Kenya Travel Tips & Safari Guides"}${page > 1 ? ` (page ${page})` : ""}`,
    description: sp.cat
      ? `${sp.cat} guides from Tour Companies in Kenya: practical, sourced articles for travellers and tourism businesses.`
      : "Travel guides, safari tips and practical advice for travellers and tourism businesses in Kenya.",
    alternates: canonicalAlt(`/blog${q.size ? `?${q}` : ""}`),
  };
}

const PER = 12;
type Post = { id: string; slug: string; title: string; excerpt: string | null; content: string; cover_url: string | null; category: string | null; featured: boolean; published_at: string | null };
const FALLBACK = "https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?auto=format&fit=crop&w=1000&q=70";

export default async function Blog({ searchParams }: { searchParams: Promise<{ cat?: string; page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  let q = supabase.from("posts").select("id, slug, title, excerpt, content, cover_url, category, featured, published_at", { count: "exact" }).eq("status", "published");
  if (sp.cat) q = q.eq("category", sp.cat);
  const [{ data, count }, cats] = await Promise.all([
    q.order("featured", { ascending: false }).order("published_at", { ascending: false }).range((page - 1) * PER, page * PER - 1),
    supabase.from("posts").select("category").eq("status", "published").not("category", "is", null),
  ]);
  const posts = (data ?? []) as Post[];
  const categories = [...new Set((cats.data ?? []).map((r) => r.category as string))].sort();
  const pages = Math.ceil((count ?? 0) / PER);
  const href = (o: { page?: string; cat?: string }) => {
    const p = new URLSearchParams();
    const cat = "cat" in o ? o.cat : sp.cat;
    if (cat) p.set("cat", cat);
    if (o.page) p.set("page", o.page);
    return `/blog${p.size ? `?${p}` : ""}`;
  };
  const [lead, ...rest] = page === 1 ? posts : [undefined, ...posts];
  return (
    <>
      <JsonLd data={[webPageLd("CollectionPage", "/blog", sp.cat ? `${sp.cat} guides` : "Kenya travel guides"), itemListLd(sp.cat ? `${sp.cat} guides` : "Kenya travel guides", posts.map((p) => ({ url: `/blog/${p.slug}`, name: p.title, image: p.cover_url })))]} />
      <PageHero crumb={[{ label: "Blog" }]} title={sp.cat ? `${sp.cat}` : "Kenya travel blog"} text="Safari tips, destination guides and news from the people who run trips across Kenya." />
      <div className="wrap section-space">
        {categories.length > 0 && (
          <div className="mb-7 flex flex-wrap gap-2">
            <Link href="/blog" className={chip(!sp.cat)}>All</Link>
            {categories.map((c) => <Link key={c} href={href({ cat: c })} className={chip(sp.cat === c)}>{c}</Link>)}
          </div>
        )}
        {!posts.length ? (
          <div className="rounded-[22px] bg-white p-10 text-center ring-1 ring-[#e6ebe3]">
            <h2 className="text-xl font-bold">No posts yet</h2>
            <p className="mt-1 text-sm text-muted">Travel guides and news will appear here soon.</p>
          </div>
        ) : (
          <>
            {lead && (
              <Link href={`/blog/${lead.slug}`} className="group mb-8 grid overflow-hidden rounded-[26px] bg-white shadow-[0_14px_40px_-26px_#0b2a1c80] ring-1 ring-[#e6ebe3] md:grid-cols-[1.15fr_1fr]">
                <div className="relative min-h-[240px] overflow-hidden"><Image src={lead.cover_url ?? FALLBACK} alt={lead.title} fill priority sizes="(max-width:768px) 100vw, 55vw" className="object-cover transition duration-700 group-hover:scale-105" /></div>
                <div className="flex flex-col justify-center p-6 md:p-10">
                  <Meta p={lead} />
                  <h2 className="mt-3 text-[clamp(24px,2.6vw,34px)] font-bold leading-tight tracking-[-0.02em] group-hover:text-brand">{lead.title}</h2>
                  <p className="mt-3 line-clamp-3 text-muted">{lead.excerpt ?? toPlain(lead.content, 220)}</p>
                  <span className="mt-5 flex items-center gap-1 text-sm font-bold text-accent">Read article <ArrowUpRight className="size-4" /></span>
                </div>
              </Link>
            )}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.filter(Boolean).map((p) => (
                <Link key={p!.id} href={`/blog/${p!.slug}`} className="group flex flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3] transition hover:-translate-y-1">
                  <div className="relative h-[190px] overflow-hidden"><Image src={p!.cover_url ?? FALLBACK} alt={p!.title} fill sizes="(max-width:640px) 100vw, 33vw" className="object-cover transition duration-700 group-hover:scale-105" /></div>
                  <div className="flex flex-1 flex-col p-5">
                    <Meta p={p!} />
                    <h3 className="mt-2 line-clamp-2 text-lg font-bold leading-snug group-hover:text-brand">{p!.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-muted">{p!.excerpt ?? toPlain(p!.content, 160)}</p>
                  </div>
                </Link>
              ))}
            </div>
            <PageLinks page={page} pages={pages} href={href} />
          </>
        )}
      </div>
    </>
  );
}

const chip = (on: boolean) => cn("rounded-full px-4 py-2 text-sm font-semibold transition", on ? "bg-brand text-white" : "bg-white text-[#3d4a42] ring-1 ring-line hover:ring-brand");

function Meta({ p }: { p: Post }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
      {p.category && <span className="rounded-full bg-brand-mint px-2.5 py-0.5 font-bold text-brand">{p.category}</span>}
      {p.published_at && <span>{formatDate(p.published_at)}</span>}
      <span className="flex items-center gap-1"><Clock className="size-3" /> {readingMinutes(p.content)} min read</span>
    </p>
  );
}
