"use client";
import Link from "next/link";
import { ArrowLeft, FileDown } from "@/lib/icons";

/** Actions above the itinerary. Hidden when printing. */
export function ItineraryToolbar({ back, layoutName, note }: { back: string; layoutName: string; note?: string }) {
  return (
    <div className="itin-toolbar sticky top-0 z-20 border-b border-sand-200 bg-sand/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[940px] flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href={back} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-ink ring-1 ring-sand-200 hover:ring-brand-400"><ArrowLeft className="size-4" /> Back to trip</Link>
        <p className="hidden text-sm text-muted sm:block">{note ?? `${layoutName} design`}</p>
        <button type="button" onClick={() => window.print()} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-800 px-5 text-sm font-bold text-white hover:bg-brand-900"><FileDown className="size-4" /> Save as PDF</button>
      </div>
    </div>
  );
}
