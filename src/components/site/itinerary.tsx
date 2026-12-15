"use client";
import { useRef } from "react";
import type { ItineraryDay } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BedDouble, UtensilsCrossed } from "@/lib/icons";

/** Day-by-day timeline: a numbered dot per day joined by a line; each day opens to show its details. */
export function Itinerary({ days }: { days: ItineraryDay[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const toggleAll = (open: boolean) => ref.current?.querySelectorAll("details").forEach((d) => (d.open = open));
  const last = days.length - 1;
  return (
    <div>
      <div className="-mt-1 mb-2 flex justify-end gap-4 text-[14px] font-bold text-brand">
        <button type="button" onClick={() => toggleAll(true)} className="min-h-10 hover:underline">Expand all</button>
        <button type="button" onClick={() => toggleAll(false)} className="min-h-10 hover:underline">Collapse all</button>
      </div>
      <ol ref={ref}>
        {days.map((d, i) => (
          <li key={d.day} className="relative flex gap-4">
            <span aria-hidden className="flex flex-col items-center">
              <span className={cn("relative z-[1] mt-3 grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white", i === last && last > 0 ? "bg-accent" : "bg-brand")}>{d.day}</span>
              {i < last && <span className="w-0.5 flex-1 bg-[#cfe3df]" />}
            </span>
            <details open={i === 0} className={cn("group min-w-0 flex-1 pb-2", i < last && "border-b border-[#f0eee8]")}>
              <summary className="flex cursor-pointer list-none items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-xs font-bold uppercase tracking-[0.1em]", i === last && last > 0 ? "text-[#c23700]" : "text-brand-deep")}>Day {d.day}</span>
                  <span className="block font-extrabold leading-snug">{d.title}</span>
                </span>
                {(d.text || d.stay || (d.meals?.length ?? 0) > 0) && <span className="text-xl font-light leading-none text-brand transition group-open:rotate-45">+</span>}
              </summary>
              {d.text && <p className="whitespace-pre-line pb-3 text-sm leading-relaxed text-[#4a5753]">{d.text}</p>}
              {(d.stay || (d.meals?.length ?? 0) > 0) && (
                <div className="flex flex-wrap gap-2 pb-3 text-[13px] font-semibold">
                  {d.stay && <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-brand-800"><BedDouble className="size-4 shrink-0 text-brand-600" /><span className="sr-only">Overnight: </span>{d.stay}</span>}
                  {d.meals && d.meals.length > 0 && <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1.5 text-accent-700"><UtensilsCrossed className="size-4 shrink-0" /><span className="sr-only">Meals: </span>{d.meals.map((m) => m[0].toUpperCase() + m.slice(1)).join(" · ")}</span>}
                </div>
              )}
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
