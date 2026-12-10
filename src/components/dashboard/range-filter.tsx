"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { RANGES } from "@/lib/date-range";

export function RangeFilter({ range, from, to }: { range: string; from: string; to: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [custom, setCustom] = useState(range === "custom");
  const go = (next: Record<string, string>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    router.push(`${path}?${p}`);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={custom ? "custom" : range}
        onChange={(e) => (e.target.value === "custom" ? setCustom(true) : (setCustom(false), go({ range: e.target.value, from: "", to: "" })))}
        className="h-9 rounded-lg border border-line bg-white px-3 text-sm font-semibold"
        aria-label="Date range"
      >
        {RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {custom && (
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); go({ range: "custom", from: String(f.get("from")), to: String(f.get("to")) }); }}>
          <input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-line bg-white px-2 text-sm" aria-label="From" />
          <span className="text-muted">–</span>
          <input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-line bg-white px-2 text-sm" aria-label="To" />
          <button className="h-9 rounded-lg bg-brand px-3 text-sm font-bold text-white">Apply</button>
        </form>
      )}
    </div>
  );
}
