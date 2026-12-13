import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { ArrowRight, CalendarCheck, MapPin, Star } from "@/lib/icons";
import type { Hotel } from "@/lib/types";
import { formatKes, niceName } from "@/lib/utils";
import { InitialsCover } from "@/components/site/initials-cover";

export function Stars({ n, className = "" }: { n: number | null; className?: string }) {
  if (!n) return null;
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${n}-star`}>
      {Array.from({ length: n }, (_, i) => <Star key={i} className="size-3.5 fill-[#f4b400] text-[#f4b400]" />)}
    </span>
  );
}

export function HotelCard({ h }: { h: Hotel }) {
  return (
    <article className="@container/card group relative flex flex-col overflow-hidden rounded-[15px] border border-line bg-white shadow-[0_4px_18px_#075e5309]">
      <div className="relative h-[200px] bg-[#54735f] compact:h-[112px]">
        {h.cover_url ? <Image src={h.cover_url} unoptimized={isPrebuiltImage(h.cover_url)} alt={h.name} fill sizes="(max-width:639px) 50vw, (max-width:1023px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : <InitialsCover name={h.name} />}
        {h.featured && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#f4b400] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#3d2600] shadow compact:right-2 compact:top-2 compact:px-2 compact:py-0.5">★ Featured</span>}
        {h.is_sample && <span className="absolute left-3 top-3 rounded-[5px] bg-white px-2 py-0.5 text-[11px] font-bold text-[#b83300]">Sample</span>}
        <span className="absolute bottom-3 left-3 rounded-[7px] bg-white px-2.5 py-1 text-xs font-bold compact:bottom-2 compact:left-2 compact:px-2 compact:py-0.5 compact:text-[11px]">{h.hotel_type}</span>
      </div>
      <div className="flex flex-1 flex-col p-5 compact:p-3">
        <Stars n={h.star_rating} />
        <h3 className="mb-1 mt-1.5 text-lg font-extrabold compact:mt-1 compact:line-clamp-2 compact:text-[15px] compact:leading-snug">
          <Link prefetch={false} href={`/hotels/${h.slug}`} className="after:absolute after:inset-0">{niceName(h.name)}</Link>
        </h3>
        <p className="flex items-center gap-1 text-xs text-muted compact:text-[11px]"><MapPin className="size-3.5 shrink-0" /> <span className="truncate">{h.location?.name ?? "Kenya"}<span className="compact:hidden">{h.location?.county ? `, ${h.location.county.name} County` : ""}</span></span></p>
        <p className="mt-2 line-clamp-2 text-[13px] text-muted compact:hidden">{h.summary}</p>
        <div className="mt-auto border-t border-line pt-3.5 compact:mt-2.5 compact:pt-2.5">
          <div className="mb-3 flex items-baseline justify-between gap-2 compact:mb-2 compact:flex-col compact:gap-0">
            <small className="text-[11px] text-muted compact:text-[10.5px]">{h.price_from ? "From, per night" : "Rates"}</small>
            <strong className={h.price_from ? "text-xl tracking-[-0.03em] text-brand compact:text-[17px]" : "text-sm font-bold text-[#56645b] compact:text-[13px]"}>{h.price_from ? formatKes(h.price_from, h.currency) : "Ask for prices"}</strong>
          </div>
          <div className="@container">
            <div className="grid grid-cols-2 gap-2 compact:grid-cols-1">
              <span className="inline-flex h-10 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[linear-gradient(135deg,#0b7b6c,#0d9482)] compact:h-9 px-2 text-[13px] font-bold text-white shadow-[0_8px_18px_-10px_#0d9482] transition group-hover:shadow-[0_10px_22px_-10px_#0d9482]">
                View hotel <ArrowRight className="hidden size-3.5 shrink-0 transition group-hover:translate-x-0.5 @[17rem]:block" />
              </span>
              <Link prefetch={false}
                href={`/hotels/${h.slug}#enquire`}
                className="relative z-10 inline-flex h-10 min-w-0 compact:hidden items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-[1.5px] border-[#EF4300]/30 bg-[#fdeee6] px-2 text-[13px] font-bold text-[#EF4300] transition hover:border-[#EF4300] hover:bg-[#EF4300] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4300] focus-visible:ring-offset-2"
              >
                <CalendarCheck className="hidden size-3.5 shrink-0 @[17rem]:block" /><span>Book<span className="hidden @[15rem]:inline"> now</span></span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
