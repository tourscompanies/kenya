import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { ArrowRight, CalendarDays } from "@/lib/icons";
import { durationLabel, formatDate, formatKes } from "@/lib/utils";
import type { PackageResult } from "@/lib/types";
import { InitialsCover } from "@/components/site/initials-cover";

export function PackageCard({ p }: { p: PackageResult }) {
  return (
    <article className="@container/card group relative flex flex-col overflow-hidden rounded-[15px] border border-line bg-white shadow-[0_4px_18px_#075e5309]">
      <div className="relative h-[210px] bg-[#54735f] compact:h-[112px]">
        {!p.cover_url ? <InitialsCover name={p.title} /> : (
          <Image src={p.cover_url} unoptimized={isPrebuiltImage(p.cover_url)} alt={p.title} fill sizes="(max-width:639px) 50vw, (max-width:1023px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
        {p.featured && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#f4b400] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#3d2600] shadow compact:right-2 compact:top-2 compact:px-2 compact:py-0.5">★ Featured</span>}
        {p.is_sample && <span className="absolute left-3 top-3 rounded-[5px] bg-white px-2 py-0.5 text-[11px] font-bold text-[#b83300]">Sample offer</span>}
        <span className="absolute bottom-3 right-3 rounded-[7px] bg-white px-2.5 py-1 text-xs font-bold compact:bottom-2 compact:right-2 compact:px-2 compact:py-0.5 compact:text-[11px]">{durationLabel(p.duration_days, p.duration_nights)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5 compact:p-3">
        <div className="mb-2 text-xs font-bold text-brand compact:mb-1 compact:line-clamp-1 compact:text-[11px]">
          {[p.destination, p.travel_style].filter(Boolean).join(" · ")}
        </div>
        <h3 className="mb-2 text-[21px] font-extrabold compact:mb-1 compact:line-clamp-2 compact:text-[15px] compact:leading-snug">
          <Link prefetch={false} href={`/packages/${p.slug}`} className="after:absolute after:inset-0">
            {p.title}
          </Link>
        </h3>
        <p className="mb-2.5 text-xs text-muted compact:mb-0 compact:line-clamp-1 compact:text-[11px]">
          Offered by <strong className="text-ink">{p.company_name}</strong>
        </p>
        <p className="line-clamp-2 text-[13px] text-muted compact:hidden">{p.summary}</p>
        <ul className="my-3 list-disc pl-4 text-xs text-[#42594b] compact:hidden">
          {p.inclusions.slice(0, 3).map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-line pt-4 compact:mt-2.5 compact:pt-2.5">
          <div>
            <small className="block text-[11px] text-muted compact:text-[10.5px]">From, per person</small>
            <strong className="block text-[22px] tracking-[-0.04em] text-brand compact:text-[17px]">{formatKes(p.price_from, p.currency)}</strong>
          </div>
          {p.next_departure && (
            <span className="flex items-center gap-1 text-[11px] text-muted compact:hidden">
              <CalendarDays className="size-3.5" /> Next: {formatDate(p.next_departure)}
            </span>
          )}
        </div>
        <span className="mt-3.5 inline-flex h-10 items-center justify-center gap-2 rounded-[9px] bg-brand text-sm font-bold text-white group-hover:bg-brand-dark compact:mt-2.5 compact:h-9 compact:text-[13px]">
          View<span className="compact:hidden"> package</span> <ArrowRight className="size-4 compact:hidden" />
        </span>
      </div>
    </article>
  );
}
