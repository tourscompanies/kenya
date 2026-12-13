import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { ArrowRight, CalendarDays, Check, Clock, Compass, MapPin, Star } from "@/lib/icons";
import { durationLabel, formatDate, formatKes } from "@/lib/utils";
import type { PackageResult } from "@/lib/types";
import { InitialsCover } from "@/components/site/initials-cover";

export function PackageCard({ p }: { p: PackageResult }) {
  const inclusions = (p.inclusions ?? []).slice(0, 3);
  return (
    <article className="@container/card group relative flex min-w-0 flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_6px_24px_#075e530d] transition-shadow hover:shadow-[0_14px_36px_#075e531c]">
      <div className="relative isolate aspect-[16/10] overflow-hidden bg-brand-deep compact:aspect-[4/3]">
        {!p.cover_url ? <InitialsCover name={p.title} /> : (
          <Image src={p.cover_url} unoptimized={isPrebuiltImage(p.cover_url)} alt={p.title} fill sizes="(max-width:639px) 100vw, (max-width:1279px) 50vw, 33vw" className="object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.035]" />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />
        <div className="absolute left-3 top-3 flex max-w-[calc(100%-24px)] flex-wrap gap-1.5 compact:left-2 compact:top-2">
          {p.featured && <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe2a2] px-2.5 py-1 text-[11px] font-bold text-[#624000]"><Star className="size-3" /> Featured</span>}
          {p.is_sample && <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-accent-dark">Sample offer</span>}
        </div>
        <span className="absolute bottom-3 left-3 inline-flex max-w-[calc(100%-24px)] items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-bold text-brand-deep compact:bottom-2 compact:left-2 compact:px-2 compact:py-1 compact:text-[10px]"><Clock className="size-3.5 shrink-0" />{durationLabel(p.duration_days, p.duration_nights)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5 compact:p-3">
        <div className="mb-3 flex min-w-0 flex-wrap items-center gap-2 text-[11px] font-semibold compact:mb-2 compact:gap-1">
          {p.travel_style && <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-brand-mint px-2.5 py-1 text-brand-deep"><Compass className="size-3 shrink-0" /><span className="truncate">{p.travel_style}</span></span>}
          {p.destination && <span className="inline-flex min-w-0 items-center gap-1 text-muted"><MapPin className="size-3.5 shrink-0 text-accent" /><span className="truncate">{p.destination}</span></span>}
        </div>
        <h3 className="mb-2 text-[20px] font-extrabold leading-snug text-brand-deep compact:mb-1 compact:text-[15px]">
          <Link prefetch={false} href={`/packages/${p.slug}`} className="line-clamp-2 after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-[22px] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">{p.title}</Link>
        </h3>
        <p className="mb-3 line-clamp-1 text-xs text-muted compact:mb-1 compact:text-[11px]">By <strong className="font-semibold text-ink">{p.company_name}</strong></p>
        {p.summary && <p className="line-clamp-2 text-[13px] leading-relaxed text-muted compact:hidden">{p.summary}</p>}
        {inclusions.length > 0 && <ul className="my-4 space-y-1.5 text-xs text-[#42594b] compact:hidden">{inclusions.map((item, i) => <li key={i} className="flex items-start gap-1.5"><Check className="mt-0.5 size-3.5 shrink-0 text-brand" /><span className="line-clamp-1">{item}</span></li>)}</ul>}
        <div className="mt-auto pt-4 compact:pt-2">
          {p.next_departure && <p className="mb-3 flex items-center gap-1.5 text-xs text-muted compact:hidden"><CalendarDays className="size-4 shrink-0 text-brand" />Next departure: {formatDate(p.next_departure)}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 compact:pt-2.5">
            <div className="min-w-0">
              {p.price_from != null && <small className="block text-[11px] text-muted">From / per person</small>}
              <strong className="block break-words text-[22px] font-extrabold leading-tight tracking-[-0.035em] text-brand-deep compact:text-[16px]">{formatKes(p.price_from, p.currency)}</strong>
            </div>
            <span className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-bold text-white transition-colors group-hover:bg-brand-deep compact:w-full">View package <ArrowRight className="size-4" /></span>
          </div>
        </div>
      </div>
    </article>
  );
}
