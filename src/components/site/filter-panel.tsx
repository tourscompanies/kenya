"use client";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/** Filters stay open beside results on large screens and collapse behind a button on phones. */
export function FilterPanel({ children, active }: { children: React.ReactNode; active?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm font-bold lg:hidden"
      >
        <span className="flex items-center gap-2"><SlidersHorizontal className="size-4" /> Filters{active ? ` (${active})` : ""}</span>
        <span className="text-brand">{open ? "Hide" : "Show"}</span>
      </button>
      <div className={cn("mt-3 lg:mt-0", open ? "block" : "hidden lg:block")}>{children}</div>
    </div>
  );
}
