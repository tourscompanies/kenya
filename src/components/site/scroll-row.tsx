"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "@/lib/icons";
import { cn } from "@/lib/utils";

/** Horizontal tab row with left/right chevrons that appear only when there is more to scroll. Keeps the active tab in view. */
export function ScrollRow({ children, className, fade = "#f6f6ee", label, separateControls = false }: { children: React.ReactNode; className?: string; fade?: string; label?: string; separateControls?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ left: false, right: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const left = el.scrollLeft > 4;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
      setEdge(prev => prev.left === left && prev.right === right ? prev : { left, right });
    };
    const active = el.querySelector<HTMLElement>("[aria-current='page']");
    if (active) {
      const row = el.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      if (item.left < row.left || item.right > row.right) el.scrollLeft += item.left - row.left - (row.width - item.width) / 2;
    }
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => { el.removeEventListener("scroll", update); ro.disconnect(); };
  }, []);

  const move = (dir: number) => ref.current?.scrollBy({ left: dir * Math.max(200, ref.current.clientWidth * 0.7), behavior: "smooth" });
  const btn = "absolute top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-[0_4px_14px_#0b2a1c26] ring-1 ring-line transition hover:bg-brand hover:text-white";
  if (separateControls) {
    const arrow = "grid size-9 shrink-0 place-items-center rounded-full border border-line bg-white text-ink shadow-sm transition enabled:hover:bg-brand enabled:hover:text-white disabled:opacity-35";
    return (
      <div className={cn("flex min-w-0 items-center gap-2", className)}>
        <button type="button" onClick={() => move(-1)} disabled={!edge.left} aria-label="Scroll left" className={arrow}><ChevronLeft className="size-4" /></button>
        <div ref={ref} role={label ? "group" : undefined} aria-label={label} className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto overscroll-x-contain scroll-smooth py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>
        <button type="button" onClick={() => move(1)} disabled={!edge.right} aria-label="Scroll right" className={arrow}><ChevronRight className="size-4" /></button>
      </div>
    );
  }
  return (
    <div className={cn("relative min-w-0", className)}>
      {edge.left && (
        <>
          <span className="pointer-events-none absolute inset-y-0 left-0 z-[5] w-14" style={{ background: `linear-gradient(90deg, ${fade}, transparent)` }} aria-hidden />
          <button type="button" onClick={() => move(-1)} aria-label="Scroll left" className={cn(btn, "left-0")}><ChevronLeft className="size-5" /></button>
        </>
      )}
      <div ref={ref} role={label ? "group" : undefined} aria-label={label} className="flex items-center gap-1 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      {edge.right && (
        <>
          <span className="pointer-events-none absolute inset-y-0 right-0 z-[5] w-14" style={{ background: `linear-gradient(270deg, ${fade}, transparent)` }} aria-hidden />
          <button type="button" onClick={() => move(1)} aria-label="Scroll right" className={cn(btn, "right-0")}><ChevronRight className="size-5" /></button>
        </>
      )}
    </div>
  );
}
