import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import Link from "next/link";
import { ArrowRight, Crown, MapPin, Sparkles } from "@/lib/icons";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { InitialsCover } from "@/components/site/initials-cover";
import { VerifiedTick } from "@/components/site/verified-tick";
import { getBadges } from "@/lib/badges";

type Row = { id: string; slug: string; name: string; tagline: string | null; logo_url: string | null; cover_url: string | null; category: string | null; category_slug?: string | null; location: string | null; plan_level: number };

/** Businesses on a paid plan. Homepage: Platinum and Lifetime. County pages: Gold and above in that county. */
export async function FeaturedListings({ county, countyName, category, categoryName, hideEmpty }: { county?: string; countyName?: string; category?: string; categoryName?: string; hideEmpty?: boolean }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("featured_members", { min_level: county || category ? 2 : 3, county_slug: county ?? null, cat_slug: category ?? null, lim: category ? 4 : 8 });
  const isHomepage = !county && !category;
  const rows = ((data ?? []) as Row[]).slice(0, isHomepage ? 8 : category ? 4 : 8);
  const vacancies = isHomepage && Array.isArray(data) ? Math.max(0, 8 - rows.length) : 0;
  const badges = await getBadges(rows.map((r) => r.id));
  const title = countyName ? `Featured in ${countyName}` : categoryName ? `Featured ${categoryName.toLowerCase()}` : "Featured listings";
  if (!rows.length && hideEmpty) return null;
  if (!rows.length && !isHomepage)
    return (
      <Link href="/pricing" className="group flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-dashed border-brand/40 bg-[linear-gradient(120deg,#ffffff,#e3f4f1)] px-6 py-5">
        <span className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-brand text-white"><Sparkles className="size-5" /></span>
          <span><strong className="block text-lg">{title}</strong><span className="text-sm text-muted">Your business could be featured here{countyName ? ` for travellers looking at ${countyName}` : " on the homepage"}.</span></span>
        </span>
        <span className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white group-hover:bg-[#d23b00]">See plans <ArrowRight className="size-4" /></span>
      </Link>
    );
  return (
    <section aria-label={title}>
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="flex items-center gap-2.5 text-[clamp(24px,2.6vw,34px)] font-extrabold tracking-[-0.02em]"><Sparkles className="size-6 text-[#e0a100]" /> {title}</h2>
        <span className="flex items-center gap-3"><span className="rounded-md border border-line px-2 py-0.5 text-xs font-bold text-muted">Sponsored</span><Link href="/pricing" className="tap whitespace-nowrap text-sm font-bold text-accent hover:underline">Get featured →</Link></span>
      </div>
      <div className={isHomepage ? "grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4" : "phone-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4"}>
        {rows.map((r) => (
          <Link prefetch={false} key={r.id} href={`/companies/${r.slug}`} className="@container/card group min-w-0 overflow-hidden rounded-[20px] border border-[#f1d58a] bg-white shadow-[0_10px_28px_-20px_#e0a100] transition hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-18px_#e0a100]">
            <div className="relative h-28 bg-[linear-gradient(135deg,#064b43,#0d9482)] compact:h-20">
              {r.cover_url ? <Image src={r.cover_url} unoptimized={isPrebuiltImage(r.cover_url)} alt={r.name} fill sizes={isHomepage ? "(max-width: 767px) 50vw, 25vw" : "(max-width:767px) 50vw, (max-width:1279px) 50vw, 25vw"} className="object-cover transition duration-500 group-hover:scale-105" /> : <InitialsCover name={r.name} size="sm" />}
              <span className={cn("absolute right-3 top-3 flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider compact:right-2 compact:top-2 compact:px-2 compact:py-0.5", r.plan_level >= 3 ? "bg-[#f4b400] text-[#3d2600]" : "bg-white text-[#8a5a15]")}><Crown className="size-3" /> Featured</span>
            </div>
            <div className="-mt-7 px-4 pb-4 compact:-mt-6 compact:px-3 compact:pb-3">
              <span className="relative grid size-14 place-items-center overflow-hidden rounded-2xl border-4 border-white compact:size-12 compact:rounded-xl compact:border-[3px] bg-brand-mint text-lg font-extrabold text-brand shadow">
                {r.logo_url ? <Image src={r.logo_url} unoptimized={isPrebuiltImage(r.logo_url)} alt={`${r.name} logo`} fill sizes="56px" className="object-cover" /> : r.name.slice(0, 1)}
              </span>
              <strong className="mt-2 flex items-center gap-1 group-hover:text-brand compact:text-[14.5px] compact:leading-snug"><span className="line-clamp-1 compact:line-clamp-2">{r.name}</span>{badges.get(r.id)?.verified && <VerifiedTick size={16} />}</strong>
              {r.tagline && <p className="line-clamp-1 text-xs text-muted">{r.tagline}</p>}
              <p className="mt-2 flex items-center justify-between gap-2 text-xs text-muted compact:flex-col compact:items-start compact:gap-0.5 compact:text-[11px]">
                <span className="flex w-full min-w-0 items-center gap-1"><MapPin className="size-3.5 shrink-0" /><span className="truncate">{[r.category, r.location].filter(Boolean).join(" · ")}</span></span>
                <span className="shrink-0 font-bold text-[#8a5a15]">{r.plan_level >= (county || category ? 2 : 3) ? PLAN_LEVEL_NAMES[Math.min(4, r.plan_level)] : "Staff selected"}</span>
              </p>
            </div>
          </Link>
        ))}
        {Array.from({ length: vacancies }, (_, i) => (
          <Link key={`available-${i}`} href="/pricing" className="@container/card group flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-dashed border-[#e5c878] bg-white transition hover:border-brand hover:shadow-md">
            <div className="relative grid h-28 place-items-center bg-[#fbf8ed] compact:h-20">
              <Crown className="size-8 text-[#b58b29] compact:size-6" aria-hidden="true" />
            </div>
            <div className="-mt-7 flex flex-1 flex-col px-4 pb-4 compact:-mt-6 compact:px-3 compact:pb-3">
              <span className="relative grid size-14 place-items-center rounded-2xl border-4 border-white bg-brand-mint text-brand shadow compact:size-12 compact:rounded-xl"><Sparkles className="size-5" /></span>
              <strong className="mt-2 text-sm leading-snug text-ink group-hover:text-brand">Featured slot available</strong>
              <p className="mt-1 text-xs text-muted">Promote your tourism business here.</p>
              <span className="mt-auto pt-2 text-xs font-bold text-brand">Get featured →</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
