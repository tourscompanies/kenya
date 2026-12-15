"use client";
import { useRef } from "react";
import type { ItineraryDay } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Day-by-day timeline: a numbered dot per day joined by a line; each day opens to show its details. */
export function Itinerary({ days }: { days: ItineraryDay[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const toggleAll = (open: boolean) => ref.current?.querySelectorAll("details").forEach((d) => (d.open = open));
  const last = days.length - 1;
  return (
    <div>
      <div className="-mt-1 mb-2 flex justify-end gap-4 text-[13px] font-bold text-brand">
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
                  <span className={cn("block text-[11px] font-bold uppercase tracking-[0.1em]", i === last && last > 0 ? "text-[#c23700]" : "text-brand-deep")}>Day {d.day}</span>
                  <span className="block font-extrabold leading-snug">{d.title}</span>
                </span>
                {d.text && <span className="text-xl font-light leading-none text-brand transition group-open:rotate-45">+</span>}
              </summary>
              {d.text && <p className="pb-3 text-sm leading-relaxed text-[#4a5753]">{d.text}</p>}
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
