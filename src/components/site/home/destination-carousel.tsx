"use client";
import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import type { CountyStat } from "@/lib/types";
import { plural } from "@/lib/utils";

const fallbacks = ["from-[#118743] to-[#095a2d]", "from-[#cf2028] to-[#7d1217]", "from-[#1f3a2c] to-[#118743]", "from-[#0c7037] to-[#cf2028]"];

export function DestinationCarousel({ counties }: { counties: CountyStat[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (dir: number) => ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-[0_6px_20px_#0b2a1c33] transition hover:bg-brand hover:text-white md:grid";
  return (
    <div className="relative">
      <button type="button" onClick={() => move(-1)} aria-label="Previous counties" className={`${arrow} -left-5`}><ChevronLeft className="size-5" /></button>
      <div ref={ref} className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {counties.map((c, i) => (
          <Link key={c.slug} href={`/counties/${c.slug}`} className="group relative isolate flex h-[300px] w-[78%] shrink-0 snap-start overflow-hidden rounded-[22px] text-white sm:w-[45%] lg:w-[calc(20%-13px)]">
            {c.image_url ? (
              <Image src={c.image_url} alt={`${c.name} County`} fill sizes="(max-width:640px) 78vw, (max-width:1024px) 45vw, 20vw" className="-z-10 object-cover transition-transform duration-500 group-hover:scale-105" />
            ) : (
              <div className={`absolute inset-0 -z-10 bg-gradient-to-br ${fallbacks[i % fallbacks.length]}`}><MapPin className="absolute -right-6 -top-6 size-40 text-white/10" /></div>
            )}
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#08201599_0%,#0820154d_45%,transparent_70%)]" />
            {c.flag_url && <Image src={c.flag_url} alt={`${c.name} flag`} width={42} height={28} className="absolute left-3.5 top-3.5 h-7 w-[42px] rounded-md object-cover shadow ring-2 ring-white/80" />}
            {c.tours > 0 && <span className="absolute right-3.5 top-3.5 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold">{plural(c.tours, "tour")}</span>}
            <div className="mt-auto p-4">
              <h3 className="text-xl font-extrabold">{c.name}</h3>
              <p className="text-xs text-white/85">{c.capital ? `${c.capital} · ` : ""}{plural(c.companies, "company", "companies")}{c.hotels ? ` · ${plural(c.hotels, "hotel")}` : ""}</p>
            </div>
          </Link>
        ))}
      </div>
      <button type="button" onClick={() => move(1)} aria-label="Next counties" className={`${arrow} -right-5`}><ChevronRight className="size-5" /></button>
    </div>
  );
}
