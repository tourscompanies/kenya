"use client";
import dynamic from "next/dynamic";
import type { MapPoint } from "./map-inner";

const MapInner = dynamic(() => import("./map-inner"), {
  ssr: false,
  loading: () => <div className="grid h-full min-h-[300px] place-items-center rounded-[14px] bg-[#e7ece4] text-sm text-muted">Loading map…</div>,
});

export type { MapPoint };
export function DirectoryMap({ points, height }: { points: MapPoint[]; height?: number }) {
  return <MapInner points={points} height={height} />;
}
