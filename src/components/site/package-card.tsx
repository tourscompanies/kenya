import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { ArrowRight, CalendarDays, Check, Clock, Compass, MapPin, Star } from "@/lib/icons";
import { durationLabel, formatDate, formatKes, tripTitle } from "@/lib/utils";
import type { PackageResult } from "@/lib/types";
import { InitialsCover } from "@/components/site/initials-cover";

export function PackageCard({ p }: { p: PackageResult }) {
  const inclusions = (p.inclusions ?? []).slice(0, 3);
  const title = tripTitle(p.title, p.company_name);
  return (
    <article className="@container/card group relative flex min-w-0 flex-col rounded-[26px] bg-white p-2.5 ring-1 ring-sand-200 transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-28px_#064a4259] motion-reduce:transition-none compact:p-1.5">
      <div className="relative isolate aspect-[16/10] overflow-hidden rounded-[20px] bg-brand-800 compact:aspect-[4/3] compact:rounded-2xl">
        {!p.cover_url ? <InitialsCover name={p.title} /> : (
          <Image src={p.cover_url} unoptimized={isPrebuiltImage(p.cover_url)} alt={title} fill sizes="(max-width:639px) 100vw, 50vw" className="object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.035]" />
        )}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute left-3 top-3 flex max-w-[calc(100%-24px)] flex-wrap gap-1.5 compact:left-2 compact:top-2">
          {p.featured && <span className="inline-flex items-center gap-1 rounded-full bg-accent-500 px-2.5 py-1 text-xs font-bold text-white"><Star className="size-3" /> Featured</span>}
          {p.is_sample && <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-accent-dark">Sample offer</span>}
        </div>
        <span className="absolute bottom-3 left-3 inline-flex max-w-[calc(100%-24px)] items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink compact:bottom-2 compact:left-2 compact:px-2 compact:py-1 compact:text-xs"><Clock className="size-3.5 shrink-0" />{durationLabel(p.duration_days, p.duration_nights)}</span>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4 compact:px-1.5 compact:pb-1.5 compact:pt-2.5">
        <div className="mb-3 flex min-w-0 flex-wrap items-center gap-2 text-xs font-semibold compact:mb-2 compact:gap-1">
          {p.travel_style && <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-brand-700"><Compass className="size-3 shrink-0" /><span className="truncate">{p.travel_style}</span></span>}
          {p.destination && <span className="inline-flex min-w-0 items-center gap-1 text-muted"><MapPin className="size-3.5 shrink-0 text-accent-500" /><span className="truncate">{p.destination}</span></span>}
        </div>
        <h3 className="mb-1.5 text-lg font-extrabold leading-snug tracking-tight text-ink compact:mb-1 compact:text-[15px]">
          <Link href={`/packages/${p.slug}`} className="line-clamp-2 after:absolute after:inset-0 after:rounded-[26px] focus-visible:outline-none focus-visible:after:rounded-[26px] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">{title}</Link>
        </h3>
        <p className="mb-3 line-clamp-1 text-xs text-muted compact:mb-1 compact:text-xs">By <strong className="font-semibold text-ink">{p.company_name}</strong></p>
        {p.external_rating ? <p className="-mt-2 mb-3 flex items-center gap-1 text-xs text-muted compact:mb-1"><Star className="size-3.5 fill-[#f4b400] text-[#f4b400]" /><strong className="text-ink">{Number(p.external_rating).toFixed(1)}</strong>{p.external_reviews ? ` · ${Number(p.external_reviews).toLocaleString("en-KE")} reviews on Viator` : ""}</p> : null}
        {p.summary && <p className="line-clamp-2 text-[14px] leading-relaxed text-muted compact:hidden">{p.summary}</p>}
        {inclusions.length > 0 && <p className="mt-3 flex items-start gap-1.5 text-xs text-[#42594b] compact:hidden"><Check className="mt-0.5 size-3.5 shrink-0 text-brand-600" /><span className="line-clamp-2">{inclusions.join(" · ")}</span></p>}
        <div className="mt-auto pt-4 compact:pt-2">
          {p.next_departure && <p className="mb-3 flex items-center gap-1.5 text-xs text-muted compact:hidden"><CalendarDays className="size-4 shrink-0 text-brand-600" />Next departure: {formatDate(p.next_departure)}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-sand-200 pt-4 compact:pt-2.5">
            <div className="min-w-0">
              {p.price_from != null && <small className="block text-xs text-muted">From, per person</small>}
              <strong className="block break-words text-[22px] font-extrabold leading-tight tracking-[-0.035em] text-ink compact:text-[16px]">{formatKes(p.price_from, p.currency)}</strong>
            </div>
            <span className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand-800 px-4 text-sm font-bold text-white transition-colors group-hover:bg-brand-900 compact:w-full">View trip <ArrowRight className="size-4" /></span>
          </div>
        </div>
      </div>
    </article>
  );
}
