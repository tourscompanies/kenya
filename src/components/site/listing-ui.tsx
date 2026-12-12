import Link from "next/link";
import { Navigation, Phone } from "@/lib/icons";
import { WhatsAppIcon } from "./whatsapp-icon";
import { cn, whatsappFor } from "@/lib/utils";

/** White rounded section used on listing pages. */
export function Section({ id, eyebrow, title, children, className, action }: { id?: string; eyebrow?: string; title: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-36 rounded-[24px] bg-white p-6 shadow-[0_10px_30px_-24px_#0b2a1c66] ring-1 ring-[#e8ece5] md:p-8", className)}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          {eyebrow && <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">{eyebrow}</p>}
          <h2 className="mt-1 text-[22px] font-bold tracking-[-0.01em] md:text-[26px]">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Key fact with icon (only rendered when there is a value). */
export function Fact({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: React.ReactNode }) {
  if (value == null || value === "" || value === false) return null;
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-2xl bg-[#f5f8f3] p-3 sm:gap-3 sm:p-3.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white text-brand shadow-sm max-[389px]:hidden sm:size-10"><Icon className="size-4 sm:size-5" /></span>
      <span className="min-w-0">
        <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-muted sm:text-[11px]">{label}</span>
        <span className="line-clamp-2 block text-[13px] font-bold leading-snug [overflow-wrap:anywhere] sm:text-sm">{value}</span>
      </span>
    </div>
  );
}

export function directionsUrl(name: string, lat?: number | null, lng?: number | null, area?: string | null) {
  return lat != null && lng != null
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, area, "Kenya"].filter(Boolean).join(" "))}`;
}

export function DirectionsButton({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold hover:border-brand hover:text-brand">
      <Navigation className="size-4" /> Get directions
    </a>
  );
}

/** Phone-only bottom bar with the main actions, so booking is always one tap away. */
export function MobileActionBar({ price, priceNote, phone, whatsapp, message, enquireHref = "#enquire" }: { price?: string | null; priceNote?: string; phone?: string | null; whatsapp?: string | null; message: string; enquireHref?: string }) {
  const wa = whatsappFor(whatsapp, phone);
  return (
    <div data-bottom-cta className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 pt-3 shadow-[0_-10px_30px_-18px_#0005] backdrop-blur lg:hidden">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          {price ? <><p className="truncate text-base font-bold leading-tight">{price}</p><p className="text-[11px] text-muted">{priceNote}</p></> : <p className="text-sm font-bold">No booking fees</p>}
        </div>
        {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} aria-label="Call" className="grid size-11 place-items-center rounded-full border border-line text-brand"><Phone className="size-5" /></a>}
        {wa ? (
          <a href={`https://wa.me/${wa}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener" className="flex h-11 items-center gap-2 rounded-full bg-[#25d366] px-5 text-sm font-bold text-white"><WhatsAppIcon className="size-5" /> WhatsApp</a>
        ) : (
          <Link href={enquireHref} className="flex h-11 items-center rounded-full bg-brand px-5 text-sm font-bold text-white">Enquire</Link>
        )}
      </div>
    </div>
  );
}
