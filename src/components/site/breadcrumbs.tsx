import Link from "next/link";
import { ChevronLeft } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { JsonLd, breadcrumbLd } from "@/lib/schema";

export type Crumb = { href?: string; label: string };

/**
 * One breadcrumb style for the whole site.
 * - Phone: a single "‹ Parent" back link (the nearest step with a link), so it never wraps.
 * - Tablet and up: a plain one-line trail with "/" separators. Middle steps collapse to "…" when the trail
 *   is long, and the current page truncates instead of wrapping.
 * "dark" sits on photos and coloured headers, "light" on plain pages.
 * The full trail is always in BreadcrumbList JSON-LD for search engines.
 * `mobileLabel` is kept for older callers and no longer used.
 */
export function Breadcrumbs({ items, tone = "light", className }: { items: Crumb[]; tone?: "light" | "dark"; className?: string; mobileLabel?: string }) {
  const dark = tone === "dark";
  const all: Crumb[] = [{ href: "/", label: "Home" }, ...items];
  const last = all.length - 1;
  const parent = [...all.slice(0, last)].reverse().find((c) => c.href) ?? all[0];
  // Long trails: keep Home, the last two ancestors and the current page.
  const collapse = all.length > 5;
  const shown = collapse ? [all[0], { label: "…" } as Crumb, ...all.slice(-3)] : all;

  const link = dark ? "text-white hover:text-white/80" : "text-brand-deep hover:text-brand";
  const sep = dark ? "text-white/50" : "text-[#9aa39f]";

  return (
    <nav aria-label="Breadcrumb" className={cn("max-w-full text-sm", className)}>
      <JsonLd data={breadcrumbLd(items)} />
      <Link href={parent.href!} className={cn("inline-flex min-h-10 items-center gap-1 font-bold sm:hidden", link)}>
        <ChevronLeft className="size-4 shrink-0" aria-hidden />
        <span className="max-w-[70vw] truncate">{parent.label}</span>
      </Link>
      <ol className={cn("hidden min-w-0 max-w-full items-center gap-2 whitespace-nowrap sm:flex", dark ? "text-white/85" : "text-[#4a5753]")}>
        {shown.map((c, i) => {
          const current = i === shown.length - 1;
          return (
            <li key={`${c.label}-${i}`} className={cn("flex items-center gap-2", current ? "min-w-0" : "shrink-0")}>
              {i > 0 && <span aria-hidden className={sep}>/</span>}
              {current ? (
                <span aria-current="page" className="truncate">{c.label}</span>
              ) : c.href ? (
                <Link href={c.href} className={cn("max-w-[200px] truncate font-semibold", link)}>{c.label}</Link>
              ) : (
                <span className="max-w-[200px] truncate">{c.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
