"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Sticky section tabs that underline the section in view. */
export function JumpNav({ sections, label = "Page sections", className }: { sections: [string, string][]; label?: string; className?: string }) {
  const [active, setActive] = useState(sections[0]?.[0]);
  useEffect(() => {
    const els = sections.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-20% 0px -68% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);
  return (
    <div className={cn("sticky top-[68px] z-30 mt-6 border-y border-line bg-white/95 backdrop-blur lg:top-[76px]", className)}>
      <nav className="wrap flex items-center gap-7 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={label}>
        {sections.map(([id, label]) => (
          <a key={id} href={`#${id}`} className={cn("whitespace-nowrap border-b-[3px] pb-3 pt-4 text-sm font-bold transition", active === id ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink")}>{label}</a>
        ))}
      </nav>
    </div>
  );
}
