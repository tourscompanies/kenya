import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { Fuel, MapPin, Settings2, Users } from "@/lib/icons";
import type { Vehicle } from "@/lib/types";
import { formatKes } from "@/lib/utils";
import { InitialsCover } from "@/components/site/initials-cover";

export function VehicleCard({ v }: { v: Vehicle }) {
  return (
    <article className="@container/card group relative flex flex-col overflow-hidden rounded-[15px] border border-line bg-white shadow-[0_4px_18px_#075e5309]">
      <div className="relative h-[180px] bg-gradient-to-br from-[#e3f4f1] to-[#d2e6d8] compact:h-[108px]">
        {v.cover_url ? <Image src={v.cover_url} unoptimized={isPrebuiltImage(v.cover_url)} alt={v.name} fill sizes="(max-width:639px) 50vw, (max-width:1023px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : <InitialsCover name={v.name} />}
        {v.featured && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#f4b400] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#3d2600] shadow compact:right-2 compact:top-2 compact:px-2 compact:py-0.5">★ Featured</span>}
        {v.is_sample && <span className="absolute left-3 top-3 rounded-[5px] bg-white px-2 py-0.5 text-[11px] font-bold text-[#b83300]">Sample</span>}
        <span className="absolute bottom-3 left-3 rounded-[7px] bg-white px-2.5 py-1 text-xs font-bold compact:bottom-2 compact:left-2 compact:px-2 compact:py-0.5 compact:text-[11px]">{v.vehicle_type}</span>
      </div>
      <div className="flex flex-1 flex-col p-5 compact:p-3">
        <h3 className="mb-1 text-lg font-extrabold compact:line-clamp-2 compact:text-[15px] compact:leading-snug">
          <Link prefetch={false} href={`/car-hire/${v.slug}`} className="after:absolute after:inset-0">{v.name}</Link>
        </h3>
        <p className="flex items-center gap-1 text-xs text-muted compact:text-[11px]"><MapPin className="size-3.5 shrink-0" /> <span className="truncate">{v.location?.name ?? "Kenya"}<span className="compact:hidden"> · {v.company?.name}</span></span></p>
        <div className="my-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#46564d] compact:my-2 compact:gap-x-2.5 compact:text-[11px]">
          {v.seats && <span className="flex items-center gap-1"><Users className="size-3.5" /> {v.seats} seats</span>}
          {v.transmission && <span className="flex items-center gap-1 compact:hidden"><Settings2 className="size-3.5" /> {v.transmission}</span>}
          {v.fuel && <span className="flex items-center gap-1 compact:hidden"><Fuel className="size-3.5" /> {v.fuel}</span>}
        </div>
        <div className="flex flex-wrap gap-1.5 compact:hidden">
          {v.with_driver && <span className="rounded bg-brand-mint px-2 py-0.5 text-[11px] font-bold text-brand">With driver</span>}
          {v.self_drive && <span className="rounded bg-[#e7f1ff] px-2 py-0.5 text-[11px] font-bold text-[#2f6fd6]">Self-drive</span>}
          {v.pop_up_roof && <span className="rounded bg-[#fff2d6] px-2 py-0.5 text-[11px] font-bold text-[#8a5300]">Pop-up roof</span>}
        </div>
        <div className="mt-auto flex items-end justify-between border-t border-line pt-3.5 compact:pt-2.5">
          <div>
            <small className="block text-[11px] text-muted">From, per day</small>
            <strong className="text-xl tracking-[-0.03em] text-brand compact:text-[17px]">{formatKes(v.daily_rate, v.currency)}</strong>
          </div>
          <span className="text-xs font-bold text-brand compact:hidden">View →</span>
        </div>
      </div>
    </article>
  );
}
