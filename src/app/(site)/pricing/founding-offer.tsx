import Link from "next/link";
import { Check, Crown } from "@/lib/icons";
import { createPublicClient } from "@/lib/supabase/public";
import { FOUNDING_FEATURES, FOUNDING_LIMIT, FOUNDING_PRICE, priceFor } from "@/lib/plans";
import { formatKes } from "@/lib/utils";

/** Founding Member offer: Gold for a year at the founding price, first 100 paying members only, with a live places counter. */
export async function FoundingOffer() {
  const { data } = await createPublicClient().rpc("founding_places_left");
  const left = Math.max(0, Number(data ?? FOUNDING_LIMIT));
  const taken = FOUNDING_LIMIT - left;
  const normal = priceFor("gold", "yearly");
  if (left <= 0) return null;
  return (
    <section id="founding" className="wrap -mt-8 scroll-mt-24 sm:-mt-10">
      <div className="relative overflow-hidden rounded-[28px] border border-accent/40 bg-gradient-to-br from-accent-soft via-white to-white p-6 shadow-soft sm:p-9">
        <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-accent-dark px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white"><Crown className="size-4" /> Founding Member offer</p>
            <h2 className="mt-4 text-[clamp(25px,3.2vw,38px)] font-extrabold leading-tight tracking-tight text-brand-deep">Gold for a full year at {formatKes(FOUNDING_PRICE)}</h2>
            <p className="mt-2 text-sm text-muted">Only for our first {FOUNDING_LIMIT} paying members. That’s {formatKes(Math.round(FOUNDING_PRICE / 12))} a month instead of {formatKes(normal)} a year, and the price stays the same every year you renew.</p>
            <ul className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
              {FOUNDING_FEATURES.map((f) => <li key={f} className="flex items-start gap-2"><span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-dark"><Check className="size-3" /></span>{f}</li>)}
            </ul>
          </div>
          <div className="rounded-[22px] bg-white p-5 ring-1 ring-line">
            <p className="text-sm font-bold text-brand-deep" aria-live="polite"><span className="text-3xl font-extrabold tabular-nums">{left}</span> of {FOUNDING_LIMIT} places left</p>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-paper" aria-hidden><div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(3, (taken / FOUNDING_LIMIT) * 100)}%` }} /></div>
            <p className="mt-2 text-xs text-muted">{taken > 0 ? `${taken} ${taken === 1 ? "company has" : "companies have"} joined` : "Be one of the first to join"}</p>
            <Link href="/pricing/checkout?plan=gold&period=yearly&founding=1" className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-accent-dark px-4 text-sm font-bold text-white hover:bg-accent">Become a Founding Member</Link>
            <p className="mt-3 text-center text-xs text-muted">Pay by M-Pesa or card · {formatKes(FOUNDING_PRICE)} once for 12 months</p>
          </div>
        </div>
      </div>
    </section>
  );
}
