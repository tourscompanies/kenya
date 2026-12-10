"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { List, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Category, Location } from "@/lib/types";
import { cn } from "@/lib/utils";

const wrapCls = "flex h-[52px] items-center gap-2.5 rounded-lg border border-[#dce2d9] bg-white px-3 text-[#78877c]";
const ctrl = "w-full min-w-0 border-0 bg-transparent text-sm text-ink outline-none";

export function SearchForm({ categories, locations }: { categories: Category[]; locations: Location[] }) {
  const router = useRouter();
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState("");
  const tabs = [{ slug: "", name: "All companies" }, ...categories.slice(0, 2).map((c) => ({ slug: c.slug, name: c.name }))];

  function go(over?: Partial<{ q: string; loc: string; cat: string }>) {
    const p = new URLSearchParams();
    const v = { q, loc, cat, ...over };
    if (v.q) p.set("q", v.q);
    if (v.loc) p.set("loc", v.loc);
    if (v.cat) p.set("cat", v.cat);
    router.push(`/companies${p.size ? `?${p}` : ""}`);
  }

  return (
    <form
      className="rounded-2xl border border-[#e7e6df] bg-white p-3.5 shadow-[0_15px_45px_#132d2724] md:p-[22px]"
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      role="search"
    >
      <div className="mb-4 flex gap-2 overflow-auto" aria-label="Search type">
        {tabs.map((t) => (
          <button
            key={t.slug}
            type="button"
            aria-pressed={cat === t.slug}
            onClick={() => setCat(t.slug)}
            className={cn("whitespace-nowrap rounded-[7px] px-3.5 py-2 text-[13px] font-bold", cat === t.slug ? "bg-brand-mint text-brand" : "bg-[#f2f3ee] text-muted")}
          >
            {t.name}
          </button>
        ))}
        <Link href="/packages" className="whitespace-nowrap rounded-[7px] bg-[#f2f3ee] px-3.5 py-2 text-[13px] font-bold text-muted">
          Travel packages →
        </Link>
      </div>
      <div className="grid grid-cols-2 items-end gap-2.5 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
        <label className="col-span-2 block lg:col-span-1">
          <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.09em] text-[#526459]">What are you looking for?</span>
          <span className={wrapCls}>
            <Search className="size-5 shrink-0" />
            <input className={ctrl} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Company, safari, beach holiday…" autoComplete="off" />
          </span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.09em] text-[#526459]">Location</span>
          <span className={wrapCls}>
            <MapPin className="size-5 shrink-0" />
            <select className={ctrl} value={loc} onChange={(e) => setLoc(e.target.value)}>
              <option value="">All locations</option>
              <optgroup label="Towns">
                {locations.filter((l) => l.kind === "town").map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
              </optgroup>
              <optgroup label="Destinations">
                {locations.filter((l) => l.kind === "destination").map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
              </optgroup>
            </select>
          </span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.09em] text-[#526459]">Category</span>
          <span className={wrapCls}>
            <List className="size-5 shrink-0" />
            <select className={ctrl} value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </span>
        </label>
        <Button type="submit" variant="accent" size="lg" className="col-span-2 lg:col-span-1">
          <Search /> Find companies
        </Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs text-muted">
        Popular searches:
        {[["Maasai Mara safaris", "Maasai Mara"], ["Diani holidays", "Diani"], ["Nairobi agencies", "Nairobi"]].map(([label, term]) => (
          <button key={term} type="button" className="border-b border-dotted border-[#a6b5a9] text-brand" onClick={() => go({ q: term, loc: "", cat: "" })}>
            {label}
          </button>
        ))}
      </div>
    </form>
  );
}
