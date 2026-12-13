"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Sticky section tabs that underline the section in view. */
export function JumpNav({ sections, label = "Page sections", className, pills = false }: { sections: [string, string][]; label?: string; className?: string; pills?: boolean }) {
  const [active, setActive] = useState(sections[0]?.[0]);
  useEffect(() => {
    const els = sections.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-20% 0px -68% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);
  return (
    <div className={cn("sticky top-[var(--site-header-height)] z-30 mt-6 border-y border-line bg-white/95 backdrop-blur", className)}>
      <nav className={cn("wrap flex items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", pills ? "gap-1.5 py-2" : "gap-7")} aria-label={label}>
        {sections.map(([id, label]) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={() => setActive(id)} className={cn("whitespace-nowrap text-sm font-bold transition", pills ? cn("rounded-full px-4 py-2.5", active === id ? "bg-brand-deep text-white" : "text-muted hover:bg-brand-mint hover:text-brand") : cn("border-b-[3px] pb-3 pt-4", active === id ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"))}>{label}</a>
        ))}
      </nav>
    </div>
  );
}
