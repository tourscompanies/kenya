import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { BadgeCheck, Clock, FileDown, MapPin, Route } from "@/lib/icons";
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
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-[22px] border border-line bg-white transition-shadow hover:shadow-[0_14px_36px_#075e531c]">
      <div className="relative aspect-[16/9] overflow-hidden bg-brand-deep">
        {it.cover_url ? <Image src={it.cover_url} unoptimized={isPrebuiltImage(it.cover_url)} alt={title} fill sizes="(max-width:639px) 100vw, (max-width:1279px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" /> : <InitialsCover name={title} />}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-bold text-brand-deep"><Clock className="size-3.5" />{durationLabel(it.duration_days, it.duration_nights)}</span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg bg-ink/85 px-2.5 py-1.5 text-xs font-bold text-white"><Route className="size-3.5" />{it.itinerary_days}-day plan</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-center gap-x-2 text-xs font-bold uppercase tracking-wide text-brand-deep">
          {it.travel_style && <span>{it.travel_style}</span>}
          {it.destination && <span className="inline-flex items-center gap-1 normal-case tracking-normal text-muted"><MapPin className="size-3.5 text-accent" />{it.destination}</span>}
        </p>
        <h3 className="mt-1.5 text-lg font-extrabold leading-snug text-ink">
          <Link prefetch={false} href={`/packages/${it.slug}#itinerary`} className="line-clamp-2 after:absolute after:inset-0 focus-visible:outline-none">{title}</Link>
        </h3>
        <p className="mt-1.5 flex items-center gap-2 text-sm text-muted">
          <span className="relative grid size-6 shrink-0 place-items-center overflow-hidden rounded-md bg-brand-mint text-[10px] font-extrabold text-brand-deep">
            {it.company_logo ? <Image src={it.company_logo} unoptimized={isPrebuiltImage(it.company_logo)} alt="" fill sizes="24px" className="object-cover" /> : it.company_name.slice(0, 2).toUpperCase()}
          </span>
          <span className="truncate font-semibold text-ink">{it.company_name}</span>
          {it.licence_verified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Licence checked" />}
        </p>
        {days.length > 0 && (
          <ol className="mt-4 space-y-0">
            {days.map((t, i) => (
              <li key={i} className="relative flex gap-3 pb-2.5 last:pb-0">
                {(i < days.length - 1 || more > 0) && <span aria-hidden className="absolute left-[9px] top-5 h-[calc(100%-12px)] w-0.5 bg-[#cfe3df]" />}
                <span className="relative grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[10px] font-extrabold text-white">{i + 1}</span>
                <span className="line-clamp-1 text-sm text-[#3b4a45]">{dayTitle(t, i + 1)}</span>
              </li>
            ))}
            {more > 0 && <li className="relative flex gap-3 pt-0.5 text-xs font-bold text-muted"><span className="w-5 text-center">+</span>{more} more {more === 1 ? "day" : "days"}</li>}
          </ol>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4 mt-5">
          <div>
            <p className="text-xs text-muted">{it.price_from != null ? "From, per person" : "Price"}</p>
            <p className="text-xl font-extrabold leading-tight text-[#c23700]">{formatKes(it.price_from, it.currency)}</p>
            {it.downloads > 0 && <p className="mt-0.5 flex items-center gap-1 text-xs text-muted"><FileDown className="size-3.5" />{it.downloads} {it.downloads === 1 ? "download" : "downloads"}</p>}
          </div>
          <Suspense><ItineraryDownload slug={it.slug} variant="outline" label="PDF" className="relative z-10 min-h-10 px-3" /></Suspense>
        </div>
      </div>
    </article>
  );
}
