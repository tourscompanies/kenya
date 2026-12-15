import Link from "next/link";
import { ChevronRight, Home } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { JsonLd, breadcrumbLd } from "@/lib/schema";

export type Crumb = { href?: string; label: string };

/**
 * One breadcrumb style for the whole site: a compact pill trail in the brand colours.
 * - Home is a round icon button; steps are separated by small chevrons; the current page is a teal pill.
 * - Phone: Home, the nearest linked parent and the current page (with "…" when steps are hidden),
 *   on one line that never wraps; the current page truncates. Tap targets are at least 36px tall.
 * - Tablet and up: the full trail; very long trails keep Home, the last two steps and the current page.
 * "dark" sits on photos and coloured headers, "light" on plain pages.
 * The full trail is always in BreadcrumbList JSON-LD for search engines.
 * `mobileLabel` is kept for older callers and no longer used.
 */
export function Breadcrumbs({ items, tone = "light", className }: { items: Crumb[]; tone?: "light" | "dark"; className?: string; mobileLabel?: string }) {
  const dark = tone === "dark";
  const all: Crumb[] = [{ href: "/", label: "Home" }, ...items];
  const last = all.length - 1;
  const parentIndex = (() => { for (let i = last - 1; i > 0; i--) if (all[i].href) return i; return 0; })();
  // Tablet+: collapse very long trails.
  const wide: (Crumb & { i: number })[] = all.length > 5 ? [{ ...all[0], i: 0 }, { label: "…", i: -1 }, ...all.slice(-3).map((c, k) => ({ ...c, i: all.length - 3 + k }))] : all.map((c, i) => ({ ...c, i }));
  // Phone: Home, … (if steps are skipped), parent, current.
  const phone = new Set([0, parentIndex, last]);
  const skipped = parentIndex > 1;

  const shell = dark ? "bg-black/25 ring-white/20 backdrop-blur-md" : "bg-white ring-brand-100 shadow-[0_6px_18px_-14px_#064a4266]";
  const linkCls = dark ? "text-white hover:bg-white/15" : "text-brand-800 hover:bg-brand-50";
  const chev = dark ? "text-white/55" : "text-brand-300";
  const currentCls = dark ? "bg-white text-brand-800" : "bg-brand-600 text-white";

  return (
    <nav aria-label="Breadcrumb" className={cn("max-w-full", className)}>
      <JsonLd data={breadcrumbLd(items)} />
      <ol className={cn("inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-full p-1 text-[13px] font-semibold ring-1 sm:text-sm", shell)}>
        {wide.map((c, k) => {
          const isHome = c.i === 0;
          const current = c.i === last;
          const onPhone = c.i === -1 ? false : phone.has(c.i);
          return (
            <li key={`${c.label}-${k}`} className={cn("flex min-w-0 items-center gap-0.5", current ? "min-w-0 shrink" : "shrink-0", !onPhone && "hidden sm:flex")}>
              {k > 0 && <ChevronRight aria-hidden className={cn("size-3.5 shrink-0", chev)} />}
              {/* Phone only: "…" between Home and the parent when steps are hidden */}
              {isHome && skipped && <span aria-hidden className={cn("order-last flex items-center gap-0.5 sm:hidden", chev)}><ChevronRight className="size-3.5" /><span className="px-1">…</span></span>}
              {current ? (
                <span aria-current="page" className={cn("inline-flex h-9 min-w-0 items-center truncate rounded-full px-3.5 font-bold sm:h-8", currentCls)}>
                  <span className="truncate">{c.label}</span>
                </span>
              ) : isHome ? (
                <Link href="/" aria-label="Home" className={cn("grid size-9 shrink-0 place-items-center rounded-full transition-colors sm:size-8", dark ? "bg-white/15 text-white hover:bg-white/25" : "bg-brand-50 text-brand-700 hover:bg-brand-100")}>
                  <Home className="size-4" />
                </Link>
              ) : c.href ? (
                <Link href={c.href} className={cn("inline-flex h-9 max-w-[38vw] items-center rounded-full px-2.5 transition-colors sm:h-8 sm:max-w-[220px]", linkCls)}>
                  <span className="truncate">{c.label}</span>
                </Link>
              ) : (
                <span className={cn("inline-flex h-9 max-w-[38vw] items-center px-2 sm:h-8 sm:max-w-[220px]", dark ? "text-white/80" : "text-muted")}><span className="truncate">{c.label}</span></span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
