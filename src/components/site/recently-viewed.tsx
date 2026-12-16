"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { History } from "@/lib/icons";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { durationLabel, formatKes } from "@/lib/utils";

/** Trips the visitor opened recently, kept only in their own browser (no account needed). */
type Item = { slug: string; title: string; cover: string | null; price: number | null; currency: string; days: number; nights: number };
const KEY = "tck.recent.v1";

function read(): Item[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.slice(0, 12) : []; } catch { return []; }
}

/** Put on a package page: remembers this trip at the front of the list. */
export function RememberView({ item }: { item: Item }) {
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify([item, ...read().filter((x) => x.slug !== item.slug)].slice(0, 12))); } catch {}
  }, [item]);
  return null;
}

/** A row of recently viewed trips; renders nothing until the visitor has viewed some. */
export function RecentlyViewed({ exclude, className = "" }: { exclude?: string; className?: string }) {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => { setItems(read().filter((x) => x.slug !== exclude).slice(0, 6)); }, [exclude]);
  if (!items.length) return null;
  return (
    <section className={className} aria-labelledby="recent-title">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id="recent-title" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-ink"><History className="size-5 text-brand-600" />Recently viewed</h2>
        <button type="button" onClick={() => { try { localStorage.removeItem(KEY); } catch {} setItems([]); }} className="text-xs font-semibold text-muted hover:text-ink">Clear</button>
      </div>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {items.map((x) => (
          <Link key={x.slug} href={`/packages/${x.slug}`} className="group w-[220px] shrink-0 snap-start overflow-hidden rounded-[20px] bg-white ring-1 ring-sand-200 transition hover:-translate-y-0.5">
            <div className="relative aspect-[16/10] bg-brand-800">
              {x.cover && <Image src={x.cover} unoptimized={isPrebuiltImage(x.cover)} alt="" fill sizes="220px" className="object-cover" />}
            </div>
            <div className="p-3">
              <p className="line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-brand-700">{x.title}</p>
              <p className="mt-1 text-xs text-muted">{durationLabel(x.days, x.nights)}{x.price != null ? ` · from ${formatKes(x.price, x.currency)}` : ""}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
