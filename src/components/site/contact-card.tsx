import { Mail, Phone } from "lucide-react";
import { Card } from "@/components/ui/card";
import { WhatsAppIcon } from "./whatsapp-icon";
import { EnquiryForm } from "./enquiry-form";
import { ClaimCard } from "./claim-card";
import { formatKes, niceName, whatsappFor } from "@/lib/utils";

/** Sticky price + WhatsApp + enquiry card for hotel and vehicle pages. */
export function ContactCard(p: {
  priceLabel: string; price: number | null; currency: string; companyId: string; companyName: string; isSample: boolean;
  whatsapp?: string | null; phone?: string | null; email?: string | null; waMessage: string;
  hotelId?: string; vehicleId?: string; dateLabel: string; messagePlaceholder: string;
  /** Listing name and link, added to the WhatsApp enquiry. */
  about?: string;
  claim?: { slug: string; name: string } | null;
}) {
  const company = niceName(p.companyName.split(" —")[0]);
  const n = p.isSample ? null : whatsappFor(p.whatsapp, p.phone);
  const wa = n ? `https://wa.me/${n}?text=${encodeURIComponent(p.waMessage)}` : null;
  return (
    <div className="space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] [scrollbar-width:thin] lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:pb-2 lg:-mx-1">
      <Card className="p-6">
        {p.price != null ? (
          <>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">From</p>
            <p className="text-[32px] font-extrabold leading-none tracking-[-0.04em]">
              {formatKes(p.price, p.currency)} <span className="text-sm font-semibold tracking-normal text-muted">{p.priceLabel}</span>
            </p>
          </>
        ) : (
          <p className="text-xl font-extrabold">Ask for prices</p>
        )}
        {wa ? (
          <a href={wa} target="_blank" rel="noopener" className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full bg-[#25d366] text-sm font-bold text-white hover:bg-[#1ebe5b]">
            <WhatsAppIcon className="size-5" /> Book on WhatsApp
          </a>
        ) : (
          p.isSample || !p.phone ? <p className="mt-4 rounded-lg bg-cream p-3 text-xs text-muted">{p.isSample ? "Sample listing: WhatsApp booking is switched off." : "WhatsApp isn’t available for this listing. Use the form below."}</p> : null
        )}
        {!p.isSample && (p.phone || p.email) && (
          <div className={`mt-3 grid gap-2 text-sm ${p.phone && p.email ? "grid-cols-[1fr_auto]" : ""}`}>
            {p.phone && (
              <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="group flex h-12 min-w-0 items-center gap-2.5 rounded-2xl border-[1.5px] border-brand/25 bg-white px-3 transition hover:border-brand hover:bg-brand hover:text-white">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand transition group-hover:bg-white/20 group-hover:text-white"><Phone className="size-4" /></span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-[11px] font-semibold text-muted group-hover:text-white/80">Call</span>
                  <span className="block truncate font-bold tabular-nums">{p.phone}</span>
                </span>
              </a>
            )}
            {p.email && (
              <a href={`mailto:${p.email}`} className="group flex h-12 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-[#EF4300]/25 bg-white px-4 font-bold text-[#EF4300] transition hover:border-[#EF4300] hover:bg-[#EF4300] hover:text-white">
                <Mail className="size-4" /> Email
              </a>
            )}
          </div>
        )}
        <p className="mt-3 text-center text-xs text-muted">Listed by <strong className="text-ink">{company}</strong></p>
      </Card>
      {p.claim && <ClaimCard slug={p.claim.slug} name={p.claim.name} />}
      <Card className="p-5" id="enquire">
        <h2 className="text-lg font-extrabold">Request to book</h2>
        <p className="mb-4 mt-1 text-sm text-muted">Send your dates. {company} confirms availability and price.</p>
        <EnquiryForm whatsapp={n} about={p.about} companyId={p.companyId} companyName={company} hotelId={p.hotelId} vehicleId={p.vehicleId} dateLabel={p.dateLabel} messagePlaceholder={p.messagePlaceholder} isSample={p.isSample} />
      </Card>
    </div>
  );
}
