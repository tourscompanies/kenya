import Link from "next/link";
import Image from "next/image";
import { MapPin, Star } from "lucide-react";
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
    <article className="group relative flex flex-col overflow-hidden rounded-[15px] border border-line bg-white shadow-[0_4px_18px_#095a2d09]">
      <div className="relative h-[200px] bg-[#54735f]">
        {h.cover_url ? <Image src={h.cover_url} alt={h.name} fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : <InitialsCover name={h.name} />}
        {h.featured && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#f4b400] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#3d2600] shadow">★ Featured</span>}
        {h.is_sample && <span className="absolute left-3 top-3 rounded-[5px] bg-white px-2 py-0.5 text-[10px] font-bold text-[#a51b21]">Sample</span>}
        <span className="absolute bottom-3 left-3 rounded-[7px] bg-white px-2.5 py-1 text-xs font-bold">{h.hotel_type}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Stars n={h.star_rating} />
        <h3 className="mb-1 mt-1.5 text-lg font-extrabold">
          <Link href={`/hotels/${h.slug}`} className="after:absolute after:inset-0">{niceName(h.name)}</Link>
        </h3>
        <p className="flex items-center gap-1 text-xs text-muted"><MapPin className="size-3.5" /> {h.location?.name ?? "Kenya"}{h.location?.county ? `, ${h.location.county.name} County` : ""}</p>
        <p className="mt-2 line-clamp-2 text-[13px] text-muted">{h.summary}</p>
        <div className="mt-auto flex items-end justify-between border-t border-line pt-3.5">
          <div>
            <small className="block text-[11px] text-muted">From, per night</small>
            <strong className="text-xl tracking-[-0.03em] text-brand">{formatKes(h.price_from, h.currency)}</strong>
          </div>
          <span className="text-xs font-bold text-brand">View →</span>
        </div>
      </div>
    </article>
  );
}
