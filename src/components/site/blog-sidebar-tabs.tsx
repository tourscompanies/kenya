"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, CalendarDays } from "@/lib/icons";
import { cn, formatDate } from "@/lib/utils";

export type MiniPost = { slug: string; title: string; cover_url: string | null; published_at: string | null };

/** Sidebar box with tabs, e.g. "Latest" and "Same topic", each a list of small post cards. */
export function BlogSidebarTabs({ tabs }: { tabs: { label: string; posts: MiniPost[] }[] }) {
  const list = tabs.filter((t) => t.posts.length);
  const [i, setI] = useState(0);
  if (!list.length) return null;
  const cur = list[Math.min(i, list.length - 1)];
  return (
    <section className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200" aria-label="More guides">
      <div role="tablist" className="grid rounded-xl bg-sand p-1" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
        {list.map((t, k) => (
          <button key={t.label} type="button" role="tab" aria-selected={k === i} onClick={() => setI(k)}
            className={cn("h-10 truncate rounded-lg px-2 text-[13px] font-extrabold uppercase tracking-wide transition", k === i ? "bg-brand-600 text-white shadow-sm" : "text-muted hover:text-ink")}>{t.label}</button>
        ))}
      </div>
      <ul className="mt-4 space-y-4" role="tabpanel">
        {cur.posts.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="group flex gap-3">
              <span className="relative size-[72px] shrink-0 overflow-hidden rounded-xl bg-brand-50">
                {p.cover_url ? <Image src={p.cover_url} alt="" fill sizes="72px" className="object-cover transition duration-300 group-hover:scale-105" /> : <span aria-hidden className="absolute inset-0 grid place-items-center bg-[linear-gradient(140deg,#0d9482,#064a42)]"><BookOpen className="size-6 text-white/40" /></span>}
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 text-[15px] font-bold leading-snug text-ink group-hover:text-brand-700">{p.title}</span>
                {p.published_at && <span className="mt-1 flex items-center gap-1.5 text-xs text-muted"><CalendarDays className="size-3.5" /> {formatDate(p.published_at)}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
