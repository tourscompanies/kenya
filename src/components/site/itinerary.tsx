"use client";
import { useRef } from "react";
import type { ItineraryDay } from "@/lib/types";

export function Itinerary({ days }: { days: ItineraryDay[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const toggleAll = (open: boolean) => ref.current?.querySelectorAll("details").forEach((d) => (d.open = open));
  return (
    <div>
      <div className="mb-3 flex justify-end gap-4 text-[13px] font-bold text-brand">
        <button type="button" onClick={() => toggleAll(true)} className="hover:underline">Expand all</button>
        <button type="button" onClick={() => toggleAll(false)} className="hover:underline">Collapse all</button>
      </div>
      <ol ref={ref} className="relative space-y-2.5 before:absolute before:bottom-8 before:left-[37px] before:top-8 before:w-px before:bg-[#d6e3d8]">
        {days.map((d, i) => (
          <li key={d.day} className="relative">
            <details open={i === 0} className="group rounded-2xl border border-line bg-white transition open:shadow-[0_6px_20px_-14px_#0b2a1c66]">
              <summary className="flex cursor-pointer list-none items-center gap-4 p-4">
                <span className="relative z-[1] grid size-11 shrink-0 place-items-center rounded-full bg-[#e3f4f1] text-[17px] font-extrabold text-brand transition group-open:bg-brand group-open:text-white">{String(d.day).padStart(2, "0")}</span>
                <span className="flex-1"><span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Day {d.day}</span><span className="font-extrabold">{d.title}</span></span>
                <span className="text-2xl font-light leading-none text-brand transition group-open:rotate-45">+</span>
              </summary>
              {d.text && <p className="px-5 pb-5 pl-[76px] text-sm leading-relaxed text-[#566a5d]">{d.text}</p>}
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
