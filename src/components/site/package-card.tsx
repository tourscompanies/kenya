import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays } from "lucide-react";
import { durationLabel, formatDate, formatKes } from "@/lib/utils";
import type { PackageResult } from "@/lib/types";
import { InitialsCover } from "@/components/site/initials-cover";

export function PackageCard({ p }: { p: PackageResult }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[15px] border border-line bg-white shadow-[0_4px_18px_#075e5309]">
      <div className="relative h-[210px] bg-[#54735f]">
        {!p.cover_url ? <InitialsCover name={p.title} /> : (
          <Image src={p.cover_url} alt={p.title} fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
        {p.featured && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#f4b400] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#3d2600] shadow">★ Featured</span>}
        {p.is_sample && <span className="absolute left-3 top-3 rounded-[5px] bg-white px-2 py-0.5 text-[10px] font-bold text-[#b83300]">Sample offer</span>}
        <span className="absolute bottom-3 right-3 rounded-[7px] bg-white px-2.5 py-1 text-xs font-bold">{durationLabel(p.duration_days, p.duration_nights)}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 text-xs font-bold text-brand">
          {[p.destination, p.travel_style].filter(Boolean).join(" · ")}
        </div>
        <h3 className="mb-2 text-[21px] font-extrabold">
          <Link href={`/packages/${p.slug}`} className="after:absolute after:inset-0">
            {p.title}
          </Link>
        </h3>
        <p className="mb-2.5 text-xs text-muted">
          Offered by <strong className="text-ink">{p.company_name}</strong>
        </p>
        <p className="line-clamp-2 text-[13px] text-muted">{p.summary}</p>
        <ul className="my-3 list-disc pl-4 text-xs text-[#42594b]">
          {p.inclusions.slice(0, 3).map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-line pt-4">
          <div>
            <small className="block text-[11px] text-muted">From, per person</small>
            <strong className="block text-[22px] tracking-[-0.04em] text-brand">{formatKes(p.price_from, p.currency)}</strong>
          </div>
          {p.next_departure && (
            <span className="flex items-center gap-1 text-[11px] text-muted">
              <CalendarDays className="size-3.5" /> Next: {formatDate(p.next_departure)}
            </span>
          )}
        </div>
        <span className="mt-3.5 inline-flex h-10 items-center justify-center gap-2 rounded-[9px] bg-brand text-sm font-bold text-white group-hover:bg-brand-dark">
          View package <ArrowRight className="size-4" />
        </span>
      </div>
    </article>
  );
}
