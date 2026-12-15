import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { BadgeCheck, Clock, FileDown, MapPin } from "@/lib/icons";
import { durationLabel, formatKes, tripTitle } from "@/lib/utils";
import { dayTitle } from "@/lib/itinerary-pdf/day-title";
import { InitialsCover } from "@/components/site/initials-cover";
import { ItineraryDownload } from "@/components/site/itinerary-download";

export type ItineraryResult = {
  id: string; slug: string; title: string; summary: string | null; destination: string | null; travel_style: string | null;
  duration_days: number; duration_nights: number; price_from: number | null; currency: string; price_kes: number | null; cover_url: string | null;
  itinerary_days: number; day_titles: string[]; company_name: string; company_slug: string; company_logo: string | null; licence_verified: boolean;
  downloads: number; featured: boolean; total: number;
};

/** An itinerary at a glance: the first days as a mini timeline, the operator, price and a PDF download. */
export function ItineraryCard({ it }: { it: ItineraryResult }) {
  const title = tripTitle(it.title, it.company_name);
  const days = it.day_titles.filter(Boolean).slice(0, 3);
  const more = it.itinerary_days - days.length;
  return (
    <article className="@container/card group relative flex min-w-0 flex-col rounded-[26px] bg-white p-2.5 compact:rounded-[20px] compact:p-1.5 ring-1 ring-sand-200 transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-28px_#064a4259] motion-reduce:transition-none">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-brand-800 compact:rounded-2xl">
        {it.cover_url ? <Image src={it.cover_url} unoptimized={isPrebuiltImage(it.cover_url)} alt={title} fill sizes="(max-width:639px) 100vw, (max-width:1279px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none" /> : <InitialsCover name={title} />}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink compact:left-2 compact:top-2 compact:px-2 compact:py-1"><Clock className="size-3.5 text-brand-600" />{durationLabel(it.duration_days, it.duration_nights)}</span>
        {it.featured && <span className="absolute right-3 top-3 rounded-full compact:hidden bg-accent-500 px-3 py-1.5 text-xs font-bold text-white">Featured</span>}
        <p className="absolute inset-x-4 bottom-3 flex items-center gap-1.5 text-sm font-semibold text-white compact:inset-x-2 compact:bottom-2 compact:text-xs"><MapPin className="size-4 shrink-0" /><span className="truncate">{it.destination ?? "Kenya"}</span></p>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4 compact:px-1.5 compact:pb-1.5 compact:pt-2.5">
        {it.travel_style && <span className="mb-2 max-w-full self-start truncate rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 compact:mb-1.5 compact:px-2">{it.travel_style}</span>}
        <h3 className="text-lg font-extrabold leading-snug tracking-tight text-ink compact:text-[15px]">
          <Link prefetch={false} href={`/packages/${it.slug}#itinerary`} className="line-clamp-2 after:absolute after:inset-0 after:rounded-[26px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand-400">{title}</Link>
        </h3>
        <p className="mt-1.5 flex min-w-0 items-center gap-2 text-sm text-muted compact:gap-1.5 compact:text-xs">
          <span className="relative grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-100 text-[10px] font-extrabold text-brand-800">
            {it.company_logo ? <Image src={it.company_logo} unoptimized={isPrebuiltImage(it.company_logo)} alt="" fill sizes="24px" className="object-cover" /> : it.company_name.slice(0, 1).toUpperCase()}
          </span>
          <span className="truncate font-semibold text-ink">{it.company_name}</span>
          {it.licence_verified && <BadgeCheck className="size-4 shrink-0 text-brand-600" aria-label="Licence checked" />}
        </p>
        {days.length > 0 && (
          <div className="mt-4 rounded-2xl bg-sand p-3.5 compact:mt-2.5 compact:rounded-xl compact:p-2.5">
            <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted compact:mb-1.5 compact:text-[10px]">You visit</p>
            <ol>
              {days.map((t, i) => (
                <li key={i} className={`relative flex items-start gap-3 pb-2.5 last:pb-0 compact:gap-2 compact:pb-1.5 ${i > 1 ? "compact:hidden" : ""}`}>
                  {(i < days.length - 1 || more > 0) && <span aria-hidden className="absolute left-[9px] top-5 h-[calc(100%-14px)] w-0.5 rounded-full bg-brand-200" />}
                  <span className={`relative grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-extrabold text-white ${i === days.length - 1 && more === 0 && i > 0 ? "bg-accent-500" : "bg-brand-600"}`}>{i + 1}</span>
                  <span className="line-clamp-1 text-sm font-medium text-ink compact:text-xs">{dayTitle(t, i + 1)}</span>
                </li>
              ))}
              {more > 0 && <li className="flex gap-3 pt-0.5 text-xs font-bold text-muted"><span className="w-5 text-center">+</span>{more} more {more === 1 ? "day" : "days"}</li>}
            </ol>
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5 compact:gap-2 compact:pt-3">
          <div className="min-w-0">
            <p className="text-xs text-muted">{it.price_from != null ? "From, per person" : "Price"}</p>
            <p className="break-words text-[22px] font-extrabold leading-tight tracking-tight text-ink compact:text-[16px]">{formatKes(it.price_from, it.currency)}</p>
            {it.downloads > 0 && <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-accent-600"><FileDown className="size-3.5" />{it.downloads} {it.downloads === 1 ? "download" : "downloads"}</p>}
          </div>
          <Suspense><ItineraryDownload slug={it.slug} variant="outline" label="PDF" className="relative z-10 min-h-11 rounded-full border-transparent bg-accent-50 px-4 text-accent-700 hover:border-accent-200 hover:text-accent-700 compact:min-h-10 compact:w-full" /></Suspense>
        </div>
      </div>
    </article>
  );
}
