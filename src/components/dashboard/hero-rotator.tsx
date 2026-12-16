"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import Link from "next/link";
import { ArrowUpRight } from "@/lib/icons";
import { cn } from "@/lib/utils";

export type RotatorItem = { key: string; href: string; title: string; sub?: string | null; meta?: string | null; image?: string | null; logo?: string | null; tag?: string | null };

/**
 * Small glass card for the traveller dashboard hero that cycles through items every few seconds.
 * Pauses while hovered or focused; dots let visitors jump to an item. Paid placements are labelled "Sponsored".
 */
export function HeroRotator({ label, icon, items, empty, interval = 5000, accent = "teal" }: {
  label: string; icon: React.ReactNode; items: RotatorItem[]; empty: { title: string; text: string; href: string; cta: string }; interval?: number; accent?: "teal" | "gold";
}) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), interval);
    return () => clearInterval(t);
  }, [paused, items.length, interval]);
  const gold = accent === "gold";
  const shell = cn("relative flex h-full min-h-[200px] w-full min-w-0 flex-col overflow-hidden rounded-2xl ring-1 backdrop-blur-md sm:min-h-[208px]", gold ? "bg-[#2a1d00]/45 ring-[#ffd76a]/45" : "bg-[#04302a]/55 ring-white/20");
  const head = (
    <div className="flex items-center justify-between gap-2 px-3 pt-3">
      <span className={cn("inline-flex min-w-0 items-center gap-1.5 truncate text-xs font-bold uppercase tracking-[0.14em]", gold ? "text-[#ffd76a]" : "text-[#b9ece3]")}>{icon}{label}</span>
    </div>
  );
  if (!items.length)
    return (
      <div className={shell}>
        {head}
        <div className="mt-auto p-3">
          <p className="text-base font-extrabold leading-tight">{empty.title}</p>
          <p className="mt-1 text-xs text-white/75">{empty.text}</p>
          <Link prefetch={false} href={empty.href} className={cn("mt-3 inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-bold", gold ? "bg-[#f4b400] text-[#3d2600] hover:bg-[#ffcc33]" : "bg-white text-brand-deep hover:bg-brand-mint")}>{empty.cta} <ArrowUpRight className="size-3.5" /></Link>
        </div>
      </div>
    );
  return (
    <div className={shell} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {head}
      <div className="relative mt-2 flex-1">
        {items.map((it, n) => (
          <Link prefetch={false}
            key={it.key}
            href={it.href}
            aria-hidden={n !== i}
            tabIndex={n === i ? 0 : -1}
            className={cn("group absolute inset-0 flex flex-col px-3 pb-3 transition-all duration-500", n === i ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0")}
          >
            <div className="relative h-[72px] overflow-hidden rounded-xl bg-white/10">
              {it.image ? <Image src={it.image} unoptimized={isPrebuiltImage(it.image)} alt="" fill sizes="220px" className="object-cover transition duration-700 group-hover:scale-105" /> : <div className={cn("absolute inset-0", gold ? "bg-[linear-gradient(135deg,#7a4a00,#f4b400)]" : "bg-[linear-gradient(135deg,#0b7b6c,#14b8a0)]")} />}
              <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/45 px-1.5 py-0.5 text-xs font-bold text-white backdrop-blur">Sponsored</span>
              {it.tag && <span className={cn("absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-xs font-extrabold", gold ? "bg-[#f4b400] text-[#3d2600]" : "bg-white text-brand-deep")}>{it.tag}</span>}
            </div>
            <div className="mt-2 flex min-w-0 items-center gap-2">
              <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-white text-sm font-extrabold text-brand-deep">
                {it.logo ? <Image src={it.logo} unoptimized={isPrebuiltImage(it.logo)} alt="" fill sizes="36px" className="object-cover" /> : it.title.slice(0, 1)}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-extrabold leading-tight"><span className="truncate">{it.title}</span><ArrowUpRight className="size-3.5 shrink-0 opacity-70 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                {it.sub && <span className="block truncate text-xs text-white/75">{it.sub}</span>}
              </span>
            </div>
            {it.meta && <span className="mt-1.5 truncate text-xs font-semibold text-white/70">{it.meta}</span>}
          </Link>
        ))}
      </div>
      {items.length > 1 && (
        <div className="flex justify-center gap-1.5 pb-2.5">
          {items.map((it, n) => (
            <button key={it.key} type="button" onClick={() => setI(n)} aria-label={`Show ${it.title}`} className={cn("h-1.5 rounded-full transition-all", n === i ? (gold ? "w-5 bg-[#ffd76a]" : "w-5 bg-white") : "w-1.5 bg-white/40 hover:bg-white/70")} />
          ))}
        </div>
      )}
    </div>
  );
}
