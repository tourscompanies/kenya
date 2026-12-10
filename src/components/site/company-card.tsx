import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "./icons";
import type { CompanyResult } from "@/lib/types";

export function CompanyCard({ c, icon }: { c: CompanyResult; icon?: string }) {
  const tags = [...c.destinations, ...c.services].slice(0, 4);
  return (
    <article className="relative flex flex-col overflow-hidden rounded-[15px] border border-[#e0e4db] bg-white shadow-[0_3px_12px_#11874306]">
      <div className="flex items-center gap-3.5 border-b border-[#edf0e9] px-5 py-5">
        <div className="relative grid size-[62px] shrink-0 place-items-center overflow-hidden rounded-[13px] bg-brand-mint text-brand">
          {c.logo_url ? (
            <Image src={c.logo_url} alt={`${c.name} logo`} fill sizes="62px" className="object-cover" />
          ) : (
            <CategoryIcon name={icon ?? "compass"} className="size-8" />
          )}
        </div>
        <div className="min-w-0">
          <h3 className="mb-1.5 text-[19px] font-extrabold">
            <Link href={`/companies/${c.slug}`} className="after:absolute after:inset-0">
              {c.name}
            </Link>
          </h3>
          <p className="flex items-center gap-1 text-xs text-muted">
            <MapPin className="size-3.5" /> {c.location ?? "Kenya"}, Kenya
            {c.distance_km != null && <span>· {Math.round(c.distance_km)} km away</span>}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {c.is_sample && <Badge variant="sample">Sample listing</Badge>}
            {c.licence_verified && (
              <Badge>
                <BadgeCheck className="size-3" /> Licence checked
              </Badge>
            )}
            {c.featured && <Badge variant="solid">Featured</Badge>}
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <p className="line-clamp-3 text-[13px] text-[#59675e]">{c.description ?? c.tagline}</p>
        <div className="mb-4 mt-3 flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span key={t} className="rounded-[5px] bg-[#f0f4ee] px-2 py-1 text-[10px] text-[#4f6554]">
              {t}
            </span>
          ))}
        </div>
        <Button size="sm" className="relative z-10 mt-auto h-10 w-full" asChild>
          <Link href={`/companies/${c.slug}`}>
            View profile <ArrowRight />
          </Link>
        </Button>
      </div>
    </article>
  );
}
