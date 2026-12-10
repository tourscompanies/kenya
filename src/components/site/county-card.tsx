import Link from "next/link";
import Image from "next/image";
import { MapPin } from "lucide-react";
import type { CountyStat } from "@/lib/types";
import { cn, plural } from "@/lib/utils";

const fallbacks = ["from-[#118743] to-[#095a2d]", "from-[#cf2028] to-[#7d1217]", "from-[#1f3a2c] to-[#118743]", "from-[#0c7037] to-[#cf2028]"];

export function CountyCard({ c, i = 0, large = false }: { c: CountyStat; i?: number; large?: boolean }) {
  return (
    <Link
      href={`/counties/${c.slug}`}
      className={cn("group relative isolate flex overflow-hidden rounded-2xl text-white", large ? "min-h-[300px] md:min-h-[380px]" : "min-h-[220px]")}
    >
      {c.image_url ? (
        <Image src={c.image_url} alt={`${c.name} County`} fill sizes="(max-width:768px) 100vw, 33vw" className="-z-10 object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <div className={cn("absolute inset-0 -z-10 bg-gradient-to-br", fallbacks[i % fallbacks.length])}>
          <MapPin className="absolute -right-6 -top-6 size-40 text-white/10" />
        </div>
      )}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#0b2a1ce6_0%,#0b2a1c30_60%,transparent)]" />
      <span className="absolute right-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-brand shadow">
        {plural(c.tours, "tour")}
      </span>
      {c.flag_url && (
        <Image src={c.flag_url} alt={`${c.name} County flag`} width={48} height={32} className="absolute left-4 top-4 h-8 w-12 rounded-md object-cover shadow ring-2 ring-white/80" />
      )}
      <div className="mt-auto p-5">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/80">County{c.capital ? ` · ${c.capital}` : ""}</p>
        <h3 className={cn("font-extrabold", large ? "text-3xl" : "text-2xl")}>{c.name}</h3>
        {c.description && <p className="mt-1 line-clamp-2 text-sm text-white/85">{c.description}</p>}
        <p className="mt-2 text-xs text-white/75">
          {[c.companies && plural(c.companies, "company", "companies"), c.hotels && plural(c.hotels, "hotel"), c.vehicles && plural(c.vehicles, "car", "cars")].filter(Boolean).join(" · ") || "Explore listings"}
        </p>
      </div>
    </Link>
  );
}
