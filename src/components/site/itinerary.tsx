"use client";
import { useRef } from "react";
import type { ItineraryDay } from "@/lib/types";

export function Itinerary({ days }: { days: ItineraryDay[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const toggleAll = (open: boolean) => ref.current?.querySelectorAll("details").forEach((d) => (d.open = open));
  return (
    <div>
      <div className="mb-3 flex justify-end gap-3 text-sm font-bold text-brand">
        <button type="button" onClick={() => toggleAll(true)} className="hover:underline">Expand all</button>
        <button type="button" onClick={() => toggleAll(false)} className="hover:underline">Collapse all</button>
      </div>
      <ol ref={ref} className="relative space-y-3 before:absolute before:bottom-6 before:left-[39px] before:top-6 before:w-px before:bg-[#cfd8cc]">
        {days.map((d, i) => (
          <li key={d.day} className="relative">
            <details open={i === 0} className="group rounded-xl bg-white p-5">
              <summary className="flex cursor-pointer list-none items-center gap-4 font-extrabold">
                <span className="relative z-[1] grid size-10 shrink-0 place-items-center rounded-full bg-brand text-sm text-white">{d.day}</span>
                <span className="flex-1"><span className="block text-[11px] font-bold uppercase tracking-wider text-muted">Day {d.day}</span>{d.title}</span>
                <span className="text-xl font-normal text-[#65836c] transition group-open:rotate-45">+</span>
              </summary>
              {d.text && <p className="mt-3 pl-14 text-sm text-[#46564d]">{d.text}</p>}
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
