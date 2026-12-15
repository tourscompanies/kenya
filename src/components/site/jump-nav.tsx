"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "@/lib/icons";
import { cn } from "@/lib/utils";

export function JumpNav({ sections, label = "Page sections", className, pills = false, scrollControls = false }: {
  sections: [string, string][]; label?: string; className?: string; pills?: boolean; scrollControls?: boolean;
}) {
  const [active, setActive] = useState(sections[0]?.[0]);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const els = sections.map(([id]) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-20% 0px -68% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);
  const move = (direction: number) => nav.current?.scrollBy({ left: direction * 190, behavior: "smooth" });
  return (
    <div className={cn("sticky top-[var(--site-header-height)] z-30 mt-6 border-y border-dashed border-sand-200 bg-white/95 backdrop-blur", className)}>
      <div className={cn("wrap flex min-w-0 items-center", scrollControls && "gap-1 sm:gap-2")}>
        {scrollControls && <button type="button" aria-label="Scroll sections left" onClick={() => move(-1)} className="grid size-8 shrink-0 place-items-center rounded-full text-brand hover:bg-brand-mint sm:hidden"><ChevronLeft className="size-4" /></button>}
        <nav ref={nav} className={cn("flex min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", pills ? "gap-1.5 py-2" : "gap-7")} aria-label={label}>
          {sections.map(([id, title]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={(e) => {
              setActive(id);
              if (nav.current) nav.current.scrollTo({ left: nav.current.scrollLeft + e.currentTarget.getBoundingClientRect().left - nav.current.getBoundingClientRect().left, behavior: "smooth" });
            }} className={cn("shrink-0 whitespace-nowrap text-sm font-bold transition", pills ? cn("rounded-full px-4 py-2", active === id ? "bg-brand-900 text-white" : "text-[#4a5753] hover:bg-white hover:text-ink") : cn("border-b-[3px] pb-3 pt-4", active === id ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"))}>{title}</a>
          ))}
        </nav>
        {scrollControls && <button type="button" aria-label="Scroll sections right" onClick={() => move(1)} className="grid size-8 shrink-0 place-items-center rounded-full text-brand hover:bg-brand-mint sm:hidden"><ChevronRight className="size-4" /></button>}
      </div>
    </div>
  );
}
