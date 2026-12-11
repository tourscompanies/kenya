import Image from "next/image";
import { Mail, MapPin, Phone, UserRound } from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";
import type { Expert } from "@/lib/types";
import { waLink } from "@/lib/utils";

export function ExpertCard({ e }: { e: Expert }) {
  const wa = e.whatsapp ? waLink(e.whatsapp, `Hello ${e.name.split(" ")[0]}, I found you on Tour Companies in Kenya and would like help planning a trip.`) : null;
  return (
    <article className="flex flex-col rounded-2xl border border-line bg-white p-5 text-center shadow-[0_4px_18px_#075e5309]">
      <div className="relative mx-auto size-24 overflow-hidden rounded-full bg-brand-mint ring-4 ring-white shadow">
        {e.photo_url ? <Image src={e.photo_url} alt={e.name} fill sizes="96px" className="object-cover" /> : <UserRound className="absolute inset-0 m-auto size-12 text-brand/60" />}
      </div>
      <h3 className="mt-3.5 text-lg font-extrabold">{e.name}</h3>
      {e.title && <p className="text-sm font-semibold text-accent">{e.title}</p>}
      {e.county && <p className="mt-1 flex items-center justify-center gap-1 text-xs text-muted"><MapPin className="size-3.5" /> {e.county.name} County</p>}
      {e.specialties.length > 0 && (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {e.specialties.slice(0, 3).map((s) => <span key={s} className="rounded bg-[#f0f4ee] px-2 py-0.5 text-[11px] text-[#4f6554]">{s}</span>)}
        </div>
      )}
      {e.languages.length > 0 && <p className="mt-2 text-[11px] text-muted">Speaks {e.languages.join(", ")}</p>}
      <div className="mt-auto space-y-2 pt-4 text-sm">
        {e.is_sample && !e.whatsapp && !e.phone ? (
          <p className="rounded-lg bg-accent-soft px-3 py-2 text-xs text-[#b83300]">Sample profile: no contact details</p>
        ) : null}
        {wa && (
          <a href={wa} target="_blank" rel="noopener" className="flex h-10 items-center justify-center gap-2 rounded-[9px] bg-[#25d366] font-bold text-white hover:bg-[#1ebe5b]">
            <WhatsAppIcon /> WhatsApp
          </a>
        )}
        <div className="grid grid-cols-2 gap-2">
          {e.phone && (
            <a href={`tel:${e.phone.replace(/\s/g, "")}`} className="flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-line font-semibold hover:bg-brand-mint" title={e.phone}>
              <Phone className="size-4 text-brand" /> Call
            </a>
          )}
          {e.email && (
            <a href={`mailto:${e.email}`} className={`flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-line font-semibold hover:bg-brand-mint ${e.phone ? "" : "col-span-2"}`} title={e.email}>
              <Mail className="size-4 text-brand" /> Email
            </a>
          )}
        </div>
        {(e.phone || e.email) && <p className="break-all text-[11px] text-muted">{[e.phone, e.email].filter(Boolean).join(" · ")}</p>}
      </div>
    </article>
  );
}
