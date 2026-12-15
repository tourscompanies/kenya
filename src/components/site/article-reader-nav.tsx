"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type ArticleSection = { id: string; title: string; level: number };

/**
 * placement "split" (default): progress bar, phone box and a sticky desktop column.
 * "mobile": progress bar and the collapsible phone box only. "sidebar": just a card for the desktop sidebar.
 */
export function ArticleReaderNav({ sections, placement = "split" }: { sections: ArticleSection[]; placement?: "split" | "sidebar" | "mobile" }) {
  const [active, setActive] = useState(sections[0]?.id);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const body = document.getElementById("article-body");
      if (!body) return;
      const rect = body.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight);
      setProgress(Math.max(0, Math.min(1, -rect.top / distance)));
      let current = sections[0]?.id;
      for (const section of sections) {
        const heading = document.getElementById(section.id);
        if (heading && heading.getBoundingClientRect().top <= 150) current = section.id;
      }
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (frame) cancelAnimationFrame(frame); };
  }, [sections]);
  const links = sections.map((section) => (
    <a key={section.id} href={`#${section.id}`} aria-current={active === section.id ? "location" : undefined}
      className={cn("block rounded-lg px-3 py-2 text-sm leading-snug transition hover:bg-brand-mint hover:text-brand-deep", section.level === 3 && "ml-3", active === section.id ? "bg-brand-mint font-bold text-brand-deep" : "text-muted")}>
      {section.title}
    </a>
  ));
  return <>
    {placement !== "sidebar" && <div aria-hidden className="pointer-events-none fixed inset-x-0 top-[var(--site-header-height)] z-30 h-0.5 origin-left bg-brand" style={{ transform: `scaleX(${progress})` }} />}
    {sections.length > 0 && <>
      <details className={cn("mb-5 rounded-2xl border border-line bg-white p-4 lg:hidden", placement === "sidebar" && "hidden")}>
        <summary className="cursor-pointer font-bold text-brand-deep">In this guide</summary>
        <nav aria-label="Article sections" className="mt-3 space-y-1">{links}</nav>
      </details>
      {placement === "sidebar" ? (
        <section className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200">
          <h2 className="mb-2 text-lg font-extrabold">In this guide</h2>
          <nav aria-label="Article sections" className="-mx-3 max-h-[50vh] space-y-0.5 overflow-y-auto">{links}</nav>
        </section>
      ) : placement === "mobile" ? null : <aside className="hidden lg:block">
        <div className="sticky top-[calc(var(--site-header-height)+24px)] max-h-[75vh] overflow-y-auto rounded-2xl border border-line bg-white p-4">
          <p className="mb-3 px-3 text-xs font-extrabold uppercase tracking-[0.15em] text-brand">In this guide</p>
          <nav aria-label="Article sections" className="space-y-1">{links}</nav>
        </div>
      </aside>}
    </>}
  </>;
}
