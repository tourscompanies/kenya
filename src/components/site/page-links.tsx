import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Compact pagination: 1 … 4 5 6 … 22, with previous/next. Wraps on small screens. */
export function PageLinks({ page, pages, href }: { page: number; pages: number; href: (p: { page?: string }) => string }) {
  if (pages <= 1) return null;
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const nums = [...set].sort((a, b) => a - b);
  const link = (n: number) => href({ page: n === 1 ? undefined : String(n) });
  const box = "grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-bold";
  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 && <Link href={link(page - 1)} className={cn(box, "border border-line bg-white")} aria-label="Previous page"><ChevronLeft className="size-4" /></Link>}
      {nums.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
          <Link href={link(n)} aria-current={n === page ? "page" : undefined} className={cn(box, n === page ? "bg-brand text-white" : "border border-line bg-white hover:border-brand")}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link href={link(page + 1)} className={cn(box, "border border-line bg-white")} aria-label="Next page"><ChevronRight className="size-4" /></Link>}
    </nav>
  );
}
