import { boardPath } from "@/lib/board-url";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import Link from "next/link";
import { ArrowRight, Crown, Trophy } from "@/lib/icons";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import type { BoardRow } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The current leaders of a Top 100 board, shown as clearly labelled sponsored placements. */
export async function SponsoredTop({ scope, slug, where }: { scope: "overall" | "category" | "county"; slug?: string; where: string }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("rank_board", { p_scope: scope, p_slug: slug ?? null, lim: 3, off: 0 });
  const rows = (data ?? []) as BoardRow[];
  const board = boardPath(scope === "overall" ? "" : `${scope}:${slug}`, undefined, "claim");
  if (!rows.length)
    return (
      <Link href={board} className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[#f4b400] bg-[#fffaf0] px-5 py-4 text-sm">
        <span className="flex items-center gap-2.5"><Crown className="size-5 text-[#f4b400]" /> <span><strong>The #1 spot {where} is free to take.</strong> <span className="text-muted">Bid to appear here as a sponsored business.</span></span></span>
        <span className="flex items-center gap-1 font-bold text-accent group-hover:underline">Claim #1 <ArrowRight className="size-4" /></span>
      </Link>
    );
  return (
    <section aria-label={`Sponsored ${where}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#8a5a15]"><Trophy className="size-4 text-[#f4b400]" /> Top {where} · Sponsored</p>
        <Link href={board} className="text-xs font-bold text-accent hover:underline">Claim a spot →</Link>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {rows.map((r) => (
          <Link key={r.company_id} href={`/companies/${r.slug}`} className={cn("group relative flex items-center gap-3 rounded-2xl border bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md", r.place === 1 ? "border-[#f4b400] shadow-[0_10px_30px_-16px_#f4b400]" : "border-line")}>
            <span className={cn("absolute -top-2.5 left-4 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-white", r.place === 1 ? "bg-[#f4b400]" : r.place === 2 ? "bg-[#9aa5ad]" : "bg-[#c47a3d]")}>#{r.place}</span>
            <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-mint font-extrabold text-brand">
              {r.logo_url ? <Image src={r.logo_url} unoptimized={isPrebuiltImage(r.logo_url)} alt={`${r.name} logo`} fill sizes="48px" className="object-cover" /> : r.name.slice(0, 1)}
            </span>
            <span className="min-w-0">
              <strong className="block truncate group-hover:text-brand">{r.name}</strong>
              <span className="block truncate text-xs text-muted">{[r.category, r.location].filter(Boolean).join(" · ")}</span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a5a15]">Sponsored{r.is_sample ? " · Sample" : ""}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
