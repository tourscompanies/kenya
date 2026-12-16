import { ArrowRight, Check, ShieldCheck, Star } from "@/lib/icons";
import { formatKes } from "@/lib/utils";

/** Rel for partner booking links: paid (affiliate) links must be marked sponsored for Google. */
export const PARTNER_REL = "sponsored nofollow noopener";

/** Booking box for a partner tour: the traveller checks dates and pays on Viator through our share link. */
export function PartnerBookCard({ href, price, currency, rating, reviews, cancellation, pickup }: {
  href: string; price: number | null; currency: string; rating: number | null; reviews: number | null; cancellation?: string | null; pickup?: boolean;
}) {
  return (
    <div className="grid gap-6 rounded-[28px] bg-white p-6 ring-1 ring-sand-200 sm:p-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-center">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-muted">From</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[38px] font-extrabold leading-none tracking-[-0.04em] text-ink">
          {formatKes(price, currency)} <span className="text-sm font-semibold tracking-normal text-muted">per person</span>
        </p>
        {rating ? (
          <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-ink">
            <Star className="size-4 fill-[#f4b400] text-[#f4b400]" /> {rating.toFixed(1)} out of 5
            {reviews ? <span className="font-normal text-muted">from {reviews.toLocaleString("en-KE")} traveller reviews on Viator</span> : null}
          </p>
        ) : null}
        <ul className="mt-5 grid gap-2.5 text-[15px] text-ink sm:grid-cols-2">
          {["Live availability and instant confirmation", "Pay securely in your own currency", cancellation ?? "Flexible cancellation on most dates", ...(pickup ? ["Hotel pickup offered"] : [])].map((t) => (
            <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-brand-600" />{t}</li>
          ))}
        </ul>
      </div>
      <div className="grid gap-3">
        <a href={href} target="_blank" rel={PARTNER_REL} className="flex h-14 items-center justify-center gap-2 rounded-full bg-accent-500 text-base font-bold text-white shadow-[0_12px_26px_-12px_#ef4300] transition hover:bg-accent-600">
          Check availability &amp; book <ArrowRight className="size-4" />
        </a>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
          <ShieldCheck className="size-4 shrink-0 text-brand-600" />
          <span>Booked and paid on Viator, a Tripadvisor company. We may earn a commission when you book, at no extra cost to you.</span>
        </p>
      </div>
    </div>
  );
}
