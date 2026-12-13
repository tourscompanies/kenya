"use client";

import { useState } from "react";
import { DirectoryMap, type MapPoint } from "./map";

/** Load map code and tiles only when a visitor asks to see the map. */
export function ExpandableLocationMap({ points }: { points: MapPoint[] }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="mt-3 rounded-xl border border-line p-3" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-bold text-brand">Show map</summary>
      {open && <div className="mt-3 overflow-hidden rounded-xl"><DirectoryMap points={points} height={280} /></div>}
    </details>
  );
}
