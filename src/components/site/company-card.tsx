import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { ArrowRight, ArrowUpRight, BadgeCheck, MapPin, MessageCircle, Sparkles } from "@/lib/icons";
import { CategoryIcon } from "./icons";
import type { CompanyResult } from "@/lib/types";
import { toPlain } from "@/lib/rich-text";
import { InitialsCover } from "@/components/site/initials-cover";
import { PlanBadge, VerifiedTick } from "@/components/site/verified-tick";
import { CustomBadge } from "@/components/site/custom-badge";
import type { Badges } from "@/lib/badges";
import { niceName } from "@/lib/utils";

export function CompanyCard({ c, icon, badges }: { c: CompanyResult; icon?: string; badges?: Badges }) {
  const tags = [...c.destinations, ...c.services].slice(0, 3);
  const about = c.tagline ?? toPlain(c.description, 200);
  return (
    <article className="@container/card group relative flex flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_10px_30px_-18px_#0b2a1c59] ring-1 ring-[#e6ebe3] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_40px_-20px_#0b2a1c73]">
      <div className="relative h-[150px] overflow-hidden bg-brand-deep compact:h-[96px]">
        {c.cover_url ? (
          <>
            <Image src={c.cover_url} unoptimized={isPrebuiltImage(c.cover_url)} alt={`${c.name}${c.location ? `, ${c.location}` : ""}`} fill sizes="(max-width:639px) 50vw, (max-width:1023px) 50vw, (max-width:1280px) 33vw, 310px" className="object-cover transition duration-700 group-hover:scale-[1.06]" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,#0b2a1c00_40%,#0b2a1c8c)]" />
          </>
        ) : <InitialsCover name={c.name} className="transition duration-700 group-hover:scale-[1.04]" />}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {c.category && <span className="compact:hidden rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-brand shadow-sm">{c.category}</span>}
          {c.featured && <span className="flex items-center gap-1 rounded-full bg-[#f4b400] px-2.5 py-1 text-[11px] font-bold text-[#3d2600] compact:px-2 compact:py-0.5"><Sparkles className="size-3" /> Featured</span>}
          {c.is_sample && <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white">Sample</span>}
        </div>
        <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-brand opacity-0 shadow transition group-hover:opacity-100"><ArrowUpRight className="size-4" /></span>
      </div>

      <div className="relative flex flex-1 flex-col px-5 pb-5 compact:px-3 compact:pb-3">
        <div className="-mt-8 mb-3 flex items-end gap-3 compact:-mt-6 compact:mb-2">
          <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-white compact:size-12 compact:rounded-xl compact:border-[3px] bg-brand-mint text-brand shadow-md">
            {c.logo_url ? <Image src={c.logo_url} unoptimized={isPrebuiltImage(c.logo_url)} alt={`${c.name} logo`} fill sizes="64px" className="object-cover" /> : <CategoryIcon name={icon ?? "compass"} className="size-7" />}
          </div>
          {c.licence_verified && <span className="compact:hidden mb-1 flex items-center gap-1 rounded-full bg-brand-mint px-2 py-0.5 text-[11px] font-bold text-brand"><BadgeCheck className="size-3.5" /> Licence checked</span>}
        </div>
        <h3 className="text-[17px] font-bold leading-snug text-ink group-hover:text-brand compact:line-clamp-2 compact:text-[14.5px]">
          <Link prefetch={false} href={`/companies/${c.slug}`} className="after:absolute after:inset-0">{niceName(c.name)}</Link>
          {badges?.verified && <VerifiedTick size={17} className="relative z-10 ml-1 -mt-0.5" />}
        </h3>
        {badges && (badges.plan >= 1 || badges.custom.length > 0) && (
          <div className="relative z-10 mt-1.5 flex flex-wrap gap-1 compact:hidden">
            {badges.plan >= 1 && <PlanBadge level={badges.plan} />}
            {badges.custom.slice(0, 3).map((b) => <CustomBadge key={b.slug} b={b} />)}
          </div>
        )}
        <p className="mt-1 flex items-center gap-1 text-[13px] text-muted compact:text-[12px]">
          <MapPin className="size-3.5 shrink-0 text-accent" /> <span className="truncate">{c.location && c.location.toLowerCase() !== "kenya" ? `${c.location}, Kenya` : "Kenya"}</span>
          {c.distance_km != null && <span className="shrink-0">· {Math.round(c.distance_km)} km</span>}
        </p>
        {about && <p className="compact:hidden mt-3 line-clamp-2 text-[13px] leading-relaxed text-[#56645b]">{about}</p>}
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 compact:hidden">
            {tags.map((t) => <span key={t} className="rounded-full bg-[#f2f5f0] px-2.5 py-1 text-[11px] font-medium text-[#4f6554]">{t}</span>)}
          </div>
        )}
        <div className="mt-auto pt-5 compact:pt-3">
          <div className="@container border-t border-[#eef1ec] pt-4 compact:border-0 compact:pt-0">
            <div className="grid grid-cols-2 gap-2 compact:grid-cols-1">
              <span className="inline-flex h-10 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[linear-gradient(135deg,#0b7b6c,#0d9482)] compact:h-9 px-2 text-[13px] font-bold text-white shadow-[0_8px_18px_-10px_#0d9482] transition group-hover:shadow-[0_10px_22px_-10px_#0d9482]">
                View profile <ArrowRight className="hidden size-3.5 shrink-0 transition group-hover:translate-x-0.5 @[17rem]:block" />
              </span>
              <Link prefetch={false}
                href={`/companies/${c.slug}#enquire`}
                className="relative z-10 inline-flex h-10 min-w-0 compact:hidden items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-[1.5px] border-[#EF4300]/30 bg-[#fdeee6] px-2 text-[13px] font-bold text-[#EF4300] transition hover:border-[#EF4300] hover:bg-[#EF4300] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4300] focus-visible:ring-offset-2"
              >
                <MessageCircle className="hidden size-3.5 shrink-0 @[17rem]:block" /><span>Enquire<span className="hidden @[15rem]:inline"> free</span></span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
