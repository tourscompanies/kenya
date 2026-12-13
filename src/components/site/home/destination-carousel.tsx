"use client";
import { useRef } from "react";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "@/lib/icons";
import type { CountyStat } from "@/lib/types";
import { plural } from "@/lib/utils";
import { countyImage } from "@/lib/fallback-images";

const fallbacks = ["from-[#0d9482] to-[#075e53]", "from-[#ef4300] to-[#b83300]", "from-[#0f4f46] to-[#0d9482]", "from-[#0b7b6c] to-[#ef4300]"];

export function DestinationCarousel({ counties }: { counties: CountyStat[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (dir: number) => ref.current?.scrollBy({ left: dir * (ref.current.clientWidth * 0.8), behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-[0_6px_20px_#0b2a1c33] transition hover:bg-brand hover:text-white md:grid";
  return (
    <div className="relative">
      <button type="button" onClick={() => move(-1)} aria-label="Previous counties" className={`${arrow} -left-5`}><ChevronLeft className="size-5" /></button>
      <div ref={ref} className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] max-sm:mx-0 max-sm:grid max-sm:grid-cols-2 max-sm:gap-3 max-sm:overflow-visible max-sm:px-0 [&::-webkit-scrollbar]:hidden">
        {counties.map((c, i) => (
          <Link key={c.slug} href={`/counties/${c.slug}`} className="group relative isolate flex h-[300px] w-[78%] shrink-0 snap-start overflow-hidden rounded-[22px] text-white max-sm:h-[190px] max-sm:w-auto max-sm:rounded-[18px] max-sm:nth-[n+7]:hidden sm:w-[45%] lg:w-[calc(20%-13px)]">
            <div className={`absolute inset-0 -z-20 bg-gradient-to-br ${fallbacks[i % fallbacks.length]}`} />
            <Image src={c.image_url ?? countyImage(c.slug, 700)} unoptimized={isPrebuiltImage(c.image_url ?? countyImage(c.slug, 700))} alt={`${c.name} County`} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 45vw, 20vw" className="-z-10 object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#04302a99_0%,#04302a4d_45%,transparent_70%)]" />
            {c.flag_url && <Image src={c.flag_url} unoptimized={isPrebuiltImage(c.flag_url)} alt={`${c.name} flag`} width={42} height={28} className="absolute left-3.5 top-3.5 h-7 w-[42px] rounded-md object-cover shadow ring-2 ring-white/80 max-sm:left-2.5 max-sm:top-2.5 max-sm:h-5 max-sm:w-[30px]" />}
            {c.tours > 0 && <span className="absolute right-3.5 top-3.5 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold max-sm:right-2.5 max-sm:top-2.5 max-sm:px-2 max-sm:py-0.5">{plural(c.tours, "tour")}</span>}
            <div className="mt-auto p-4 max-sm:p-3">
              <h3 className="text-xl font-extrabold max-sm:text-[17px]">{c.name}</h3>
              <p className="text-xs text-white/85 max-sm:line-clamp-2 max-sm:text-[11px]">{c.capital ? `${c.capital} · ` : ""}{plural(c.companies, "company", "companies")}{c.hotels ? ` · ${plural(c.hotels, "hotel")}` : ""}</p>
            </div>
          </Link>
        ))}
      </div>
      <button type="button" onClick={() => move(1)} aria-label="Next counties" className={`${arrow} -right-5`}><ChevronRight className="size-5" /></button>
    </div>
  );
}
