"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type ExperienceTab = { id: string; label: string; href: string; more: string; content: React.ReactNode };

/** Tabbed "Top Local Experiences" block; each tab's content is rendered on the server. */
export function ExperienceTabs({ tabs }: { tabs: ExperienceTab[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const current = tabs.find((t) => t.id === active) ?? tabs[0];
  return (
    <div>
      <div role="tablist" aria-label="Top local experiences" className="mb-6 flex gap-2 overflow-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === current?.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setActive(t.id)}
            className={cn(
              "whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-bold transition",
              t.id === current?.id ? "border-brand bg-brand text-white shadow-soft" : "border-line bg-white text-[#46564d] hover:border-brand",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={t.id !== current?.id}>
          {t.content}
          <div className="mt-6 text-center">
            <Link href={t.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-brand/25 bg-white px-5 text-sm font-extrabold text-brand transition hover:border-brand hover:bg-brand-mint">
              {t.more} <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
