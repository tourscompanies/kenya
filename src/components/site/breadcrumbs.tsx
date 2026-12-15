import Link from "next/link";
import { ChevronRight, Home } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { JsonLd, breadcrumbLd } from "@/lib/schema";

export type Crumb = { href?: string; label: string };

/**
 * One breadcrumb style for the whole site: a pill with a home icon, chevrons between steps and the current
 * page highlighted. "dark" sits on photos and coloured headers, "light" on plain pages.
 */
export function Breadcrumbs({ items, tone = "light", className, mobileLabel }: { items: Crumb[]; tone?: "light" | "dark"; className?: string; mobileLabel?: string }) {
  const dark = tone === "dark";
  const last = items.length - 1;
  return (
    <nav aria-label="Breadcrumb" className={cn("max-w-full", className)}>
      <JsonLd data={breadcrumbLd(items)} />
      <ol
        className={cn(
          "inline-flex max-w-full items-center gap-0.5 rounded-full p-1 text-[13px] font-semibold",
          mobileLabel ? "flex-nowrap" : "flex-wrap",
          dark ? "bg-white/12 text-white ring-1 ring-white/25 backdrop-blur-md" : "bg-white text-[#56645b] shadow-[0_6px_18px_-12px_#0b2a1c4d] ring-1 ring-line",
        )}
      >
        <li className="flex items-center">
          <Link href="/" aria-label="Home" className={cn("grid size-7 place-items-center rounded-full transition", dark ? "bg-white/15 hover:bg-white/30" : "bg-brand-mint text-brand hover:bg-brand hover:text-white")}>
            <Home className="size-3.5" />
          </Link>
        </li>
        {items.map((c, i) => (
          <li key={`${c.label}-${i}`} className={cn("min-w-0 items-center", mobileLabel && i > 0 && i !== last ? "hidden sm:flex" : "flex")}>
            <ChevronRight className={cn("mx-0.5 size-3.5 shrink-0", dark ? "text-white/50" : "text-[#b3bdb6]")} />
            {i === last ? (
              <span aria-current="page" className={cn("min-w-0 max-w-[200px] truncate rounded-full px-3 py-1 font-bold sm:max-w-[320px]", dark ? "bg-white text-brand-deep" : "bg-brand-mint text-brand-deep")}>
                {mobileLabel ? <><span className="sm:hidden">{mobileLabel}</span><span className="hidden sm:inline">{c.label}</span></> : c.label}
              </span>
            ) : c.href ? (
              <Link href={c.href} className={cn("max-w-[180px] truncate rounded-full px-2.5 py-1 transition", dark ? "hover:bg-white/15" : "hover:bg-[#f2f5f0] hover:text-ink")}>
                {c.label}
              </Link>
            ) : (
              <span className="max-w-[180px] truncate px-2.5 py-1">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
