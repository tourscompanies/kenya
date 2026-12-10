"use client";
import dynamic from "next/dynamic";

const Skeleton = ({ h = 260 }: { h?: number }) => <div className="animate-pulse rounded-lg bg-[#f0f2f4]" style={{ height: h }} />;

// Charts load on demand so dashboards render their numbers first.
export const TrendChart = dynamic(() => import("./charts-inner").then((m) => m.TrendChart), { ssr: false, loading: () => <Skeleton /> });
export const BarList = dynamic(() => import("./charts-inner").then((m) => m.BarList), { ssr: false, loading: () => <Skeleton /> });
export const Donut = dynamic(() => import("./charts-inner").then((m) => m.Donut), { ssr: false, loading: () => <Skeleton h={240} /> });
