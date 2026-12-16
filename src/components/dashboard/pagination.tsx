import Link from "next/link";
import { cn } from "@/lib/utils";

/** Server-side pagination links that keep the current filters. */
export function Pagination({ total, page, perPage, basePath, params }: { total: number; page: number; perPage: number; basePath: string; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: p > 1 ? String(p) : undefined })) if (v) q.set(k, v);
    return `${basePath}${q.size ? `?${q}` : ""}`;
  };
  const from = total ? (page - 1) * perPage + 1 : 0;
  const to = Math.min(total, page * perPage);
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <span>{from}–{to} of {total}</span>
      {pages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          {nums.map((n, i) => (
            <span key={n} className="flex items-center gap-1">
              {i > 0 && n - nums[i - 1] > 1 && <span className="px-1">…</span>}
              <Link prefetch={false} href={href(n)} aria-current={n === page ? "page" : undefined} className={cn("grid size-9 place-items-center rounded-lg font-bold", n === page ? "bg-brand text-white" : "bg-white hover:bg-brand-mint")}>{n}</Link>
            </span>
          ))}
        </nav>
      )}
    </div>
  );
}
