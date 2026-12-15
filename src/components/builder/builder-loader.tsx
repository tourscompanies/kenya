"use client";
import dynamic from "next/dynamic";

/** Loads the builder in the browser only (it works with photos on the device), with a light placeholder. */
export const BuilderLoader = dynamic(() => import("./itinerary-builder").then((m) => m.ItineraryBuilder), {
  ssr: false,
  loading: () => (
    <div className="grid animate-pulse gap-6 motion-reduce:animate-none lg:grid-cols-[minmax(0,1fr)_440px]" aria-busy="true" aria-label="Loading the itinerary builder">
      <div className="space-y-5">{[0, 1, 2].map((i) => <div key={i} className="h-64 rounded-[22px] bg-white ring-1 ring-sand-200" />)}</div>
      <div className="hidden h-[620px] rounded-2xl bg-white ring-1 ring-sand-200 lg:block" />
    </div>
  ),
});
