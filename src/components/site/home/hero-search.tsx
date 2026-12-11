"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BedDouble, Building2, CarFront, Compass, Hourglass, List, MapPin, Search, Star } from "lucide-react";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

type County = { slug: string; name: string };
const TABS = [
  { id: "companies", label: "Tour companies", icon: Building2, path: "/companies", tone: "bg-[#e3f4f1] text-brand" },
  { id: "packages", label: "Packages", icon: Compass, path: "/packages", tone: "bg-[#fdeee6] text-accent" },
  { id: "hotels", label: "Hotels", icon: BedDouble, path: "/hotels", tone: "bg-[#fff3dc] text-[#b26b00]" },
  { id: "cars", label: "Car hire", icon: CarFront, path: "/car-hire", tone: "bg-[#ece9fb] text-[#5b45c9]" },
] as const;

const field = "flex h-[52px] items-center gap-2.5 rounded-xl border border-[#e3e7e1] bg-white px-3.5 focus-within:border-brand";
const ctrl = "w-full min-w-0 border-0 bg-transparent text-sm font-semibold text-ink outline-none";
const lbl = "block text-[11px] font-semibold text-muted";

/** Travelora-style tabbed search: each tab searches its own listing page. */
export function HeroSearch({ counties, categories }: { counties: County[]; categories: Category[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("companies");
  const [county, setCounty] = useState("");
  const [q, setQ] = useState("");
  const [extra, setExtra] = useState("");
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
    <form onSubmit={submit} role="search" className="rounded-[24px] bg-white p-3 shadow-[0_24px_60px_-24px_#0b2a1c55] ring-1 ring-[#e9ece6] md:px-5 md:py-4">
      <div className="mb-3 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-[#eef0ec] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="What to search">
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => { setTab(x.id); setExtra(""); }}
            className={cn("relative flex shrink-0 items-center gap-2 rounded-xl px-3 pb-2.5 pt-0.5 text-sm font-bold transition", tab === x.id ? "text-ink" : "text-muted hover:text-ink")}
          >
            <span className={cn("grid size-7 place-items-center rounded-lg", x.tone)}><x.icon className="size-4" /></span>
            {x.label}
            {tab === x.id && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-brand" />}
          </button>
        ))}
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
