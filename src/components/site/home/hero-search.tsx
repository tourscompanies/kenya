"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { BedDouble, Building2, ChevronLeft, ChevronRight, CarFront, Compass, Hourglass, List, MapPin, Search, Star } from "@/lib/icons";
import { categoryIcons } from "@/components/site/icons";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

type County = { slug: string; name: string };
const TABS = [
  { id: "companies", label: "Tour companies", icon: Building2, path: "/companies", tone: "bg-[#e3f4f1] text-brand" },
  { id: "packages", label: "Packages", icon: Compass, path: "/packages", tone: "bg-[#fdeee6] text-accent" },
  { id: "hotels", label: "Hotels", icon: BedDouble, path: "/hotels", tone: "bg-[#fff3dc] text-[#b26b00]" },
  { id: "cars", label: "Car hire", icon: CarFront, path: "/car-hire", tone: "bg-[#ece9fb] text-[#5b45c9]" },
] as const;

const field = "flex min-w-0 h-[52px] items-center gap-2.5 rounded-xl border border-[#e3e7e1] bg-white px-3.5 focus-within:border-brand";
const ctrl = "w-full min-w-0 border-0 bg-transparent text-sm font-semibold text-ink outline-none";
const lbl = "block text-[11px] font-semibold text-muted";

/** Travelora-style tabbed search: each tab searches its own listing page. */
export function HeroSearch({ counties, categories }: { counties: County[]; categories: Category[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("companies");
  const [county, setCounty] = useState("");
  const [q, setQ] = useState("");
  const [extra, setExtra] = useState("");
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const tabs = [...TABS, ...categories.map((c, i) => ({
    id: "companies" as const, label: c.name, icon: categoryIcons[c.icon] ?? Compass,
    path: "/companies", tone: TABS[i % TABS.length].tone, category: c.slug,
  }))];
  const selected = tab === "companies" && extra ? extra : tab;
  useEffect(() => {
    const el = rail.current!;
    const update = () => setEdges({ left: el.scrollLeft > 1, right: el.scrollWidth - el.clientWidth - el.scrollLeft > 1 });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer.disconnect(); el.removeEventListener("scroll", update); };
  }, [categories]);
  useEffect(() => {
    const el = rail.current!;
    const active = el.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!active) return;
    const a = active.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (a.left < r.left || a.right > r.right) el.scrollBy({ left: a.left + a.width / 2 - r.left - r.width / 2 });
  }, [selected]);
  const move = (direction: number) => {
    const el = rail.current!;
    el.scrollBy({ left: direction * el.clientWidth * 0.8 });
  };
  const arrow = "grid size-9 shrink-0 place-items-center rounded-full border border-line text-brand enabled:hover:bg-brand-mint disabled:opacity-30";
  const t = TABS.find((x) => x.id === tab)!;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (county) p.set("county", county);
    if (extra) p.set(tab === "companies" ? "cat" : tab === "packages" ? "max_days" : "stars", extra);
    router.push(`${t.path}${p.size ? `?${p}` : ""}`);
  }

  return (
    <form onSubmit={submit} role="search" className="rounded-[24px] bg-white p-3.5 shadow-[0_24px_60px_-24px_#0b2a1c55] ring-1 ring-[#e9ece6] md:px-5 md:py-4">
      <div className="mb-3 flex min-w-0 items-center gap-2 border-b border-[#eef0ec] pb-2">
        <button type="button" aria-label="Previous categories" disabled={!edges.left} onClick={() => move(-1)} className={arrow}><ChevronLeft className="size-5" /></button>
        <div ref={rail} role="group" aria-label="What to search" className="flex min-w-0 flex-1 gap-2 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((x) => {
            const category = "category" in x ? x.category : "";
            const id = category || x.id;
            const active = selected === id;
            return (
              <button key={id} type="button" aria-pressed={active}
                onClick={() => { setTab(x.id); setExtra(category); }}
                className={cn("relative flex shrink-0 items-center gap-2 rounded-xl px-3 pb-2.5 pt-1 text-sm font-bold transition focus-visible:outline-offset-[-2px]", active ? "text-ink" : "text-muted hover:text-ink")}
              >
                <span className={cn("grid size-7 place-items-center rounded-lg", x.tone)}><x.icon className="size-4" /></span>
                {x.label}
                {active && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-brand" />}
              </button>
            );
          })}
        </div>
        <button type="button" aria-label="Next categories" disabled={!edges.right} onClick={() => move(1)} className={arrow}><ChevronRight className="size-5" /></button>
      </div>
      <div className={cn("grid gap-3 sm:grid-cols-2", tab === "cars" ? "lg:grid-cols-[1fr_1.3fr_auto]" : "lg:grid-cols-[1fr_1.3fr_1fr_auto]")}>
        <label className={field}>
          <MapPin className="size-5 shrink-0 text-brand" />
          <span className="min-w-0 flex-1">
            <span className={lbl}>Where to?</span>
            <select className={ctrl} value={county} onChange={(e) => setCounty(e.target.value)}>
              <option value="">All 47 counties</option>
              {counties.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </span>
        </label>
        <label className={field}>
          <Search className="size-5 shrink-0 text-brand" />
          <span className="min-w-0 flex-1">
            <span className={lbl}>{tab === "companies" ? "Company or service" : tab === "packages" ? "Tour or destination" : tab === "hotels" ? "Hotel, lodge or camp" : "Vehicle"}</span>
            <input className={ctrl} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "companies" ? "Safari, beach, Nairobi…" : tab === "packages" ? "Maasai Mara, Diani…" : tab === "hotels" ? "Tented camp, resort…" : "Land Cruiser, van…"} />
          </span>
        </label>
        {tab !== "cars" && (
          <label className={field}>
            {tab === "companies" ? <List className="size-5 shrink-0 text-brand" /> : tab === "packages" ? <Hourglass className="size-5 shrink-0 text-brand" /> : <Star className="size-5 shrink-0 text-brand" />}
            <span className="min-w-0 flex-1">
              <span className={lbl}>{tab === "companies" ? "Category" : tab === "packages" ? "Trip length" : "Star rating"}</span>
              <select className={ctrl} value={extra} onChange={(e) => setExtra(e.target.value)}>
                {tab === "companies" && <><option value="">All categories</option>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</>}
                {tab === "packages" && <><option value="">Any length</option><option value="3">Up to 3 days</option><option value="7">Up to a week</option><option value="14">Up to 2 weeks</option></>}
                {tab === "hotels" && <><option value="">Any rating</option><option value="3">3 stars and up</option><option value="4">4 stars and up</option><option value="5">5 stars</option></>}
              </select>
            </span>
          </label>
        )}
        <button className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-brand px-7 text-sm font-bold text-white transition hover:bg-[#0b7b6c] sm:col-span-2 lg:col-span-1">
          <Search className="size-4" /> Search now
        </button>
      </div>
    </form>
  );
}
