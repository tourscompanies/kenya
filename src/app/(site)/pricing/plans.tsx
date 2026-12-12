"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Check, Crown, Loader2, Sparkles, X } from "@/lib/icons";
import { requestPlan } from "@/app/actions/plans";
import { PERIODS, PLANS, priceFor, type Period } from "@/lib/plans";
import { cn } from "@/lib/utils";

const styles = {
  free: { tile: "bg-paper text-muted", line: "bg-line", note: "Build your presence" },
  standard: { tile: "bg-brand-mint text-brand-deep", line: "bg-brand", note: "Grow your business" },
  gold: { tile: "bg-accent-soft text-accent-dark", line: "bg-accent", note: "Expand your reach" },
  platinum: { tile: "bg-brand-mint text-brand-deep", line: "bg-brand-dark", note: "Stand above the rest" },
  enterprise: { tile: "bg-white text-brand-deep", line: "bg-accent", note: "Lead the market" },
  lifetime: { tile: "bg-brand-mint text-brand-deep", line: "bg-brand-dark", note: "Legacy membership" },
} as const;

export function PricingPlans({ signedIn, hasCompany, current }: { signedIn: boolean; hasCompany: boolean; current: string | null }) {
  const [period, setPeriod] = useState<Period>("monthly");
  const [state, action, pending] = useActionState(requestPlan, undefined);
  const [chosen, setChosen] = useState<string | null>(null);
  const per = PERIODS.find((p) => p.id === period)!;
  return (
    <section id="plans" className="wrap relative z-10 scroll-mt-24 pb-14">
      <div className="mx-auto mb-9 flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-line bg-white p-1.5 shadow-soft">
        {PERIODS.map((p) => (
          <button key={p.id} type="button" aria-pressed={period === p.id} onClick={() => setPeriod(p.id)} className={cn("flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:px-5 sm:text-sm", period === p.id ? "bg-brand-deep text-white" : "text-muted hover:bg-brand-mint")}>
            {p.label}{p.discount > 0 && <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-extrabold", period === p.id ? "bg-accent-soft text-accent-dark" : "bg-accent-soft text-accent-dark")}>−{Math.round(p.discount * 100)}%</span>}
          </button>
        ))}
      </div>
      {state?.message && (
        <p className={cn("mx-auto mb-6 max-w-2xl rounded-xl p-4 text-center text-sm font-semibold", state.ok ? "bg-brand-mint text-brand-deep" : "bg-accent-soft text-[#b83300]")} role="status">
          {state.message} {state.needAuth && <Link href="/login?next=/pricing" className="underline">Sign in</Link>}
        </p>
      )}
      <div className="grid auto-rows-fr gap-x-4 gap-y-7 sm:grid-cols-2 xl:grid-cols-5">
        {PLANS.map((p) => {
          const total = p.id === "free" ? 0 : priceFor(p.id, period);
          const monthly = Math.round(total / per.months);
          const isCurrent = current === p.name;
          const dark = p.id === "enterprise";
          const gold = p.id === "gold";
          const theme = styles[p.id];
          const cta = cn("flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-2 py-2 text-center text-xs font-bold transition hover:brightness-95 disabled:opacity-60 sm:text-sm", dark ? "bg-accent-dark text-white" : gold ? "bg-accent-dark text-white" : p.id === "free" ? "border border-line bg-white text-brand-deep hover:bg-paper" : "bg-brand-mint text-brand-deep hover:bg-brand/15");
          return (
            <article key={p.id} className={cn("relative flex min-w-0 flex-col rounded-[24px] border px-5 pb-6 pt-7 transition duration-200 hover:-translate-y-1", dark ? "border-brand-deep bg-gradient-to-br from-brand-dark to-brand-deep text-white shadow-soft" : gold ? "border-accent bg-gradient-to-br from-accent-soft to-white shadow-soft" : "border-line bg-white shadow-soft")}>
              <span aria-hidden className={cn("absolute inset-x-6 top-0 h-1 rounded-b-full", theme.line)} />
              {gold && <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-accent-dark px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">Most popular</span>}
              <span className={cn("mb-4 grid size-11 place-items-center rounded-[14px]", theme.tile)}>{gold || dark ? <Crown className="size-5" /> : <Sparkles className="size-5" />}</span>
              <p className={cn("text-[10px] font-bold uppercase tracking-[0.12em]", dark ? "text-brand-mint" : "text-muted")}>{theme.note}</p>
              <h2 className="mt-1 text-2xl font-extrabold">{p.name}</h2>
              <p className={cn("mt-2 min-h-[60px] text-xs leading-relaxed", dark ? "text-brand-mint" : "text-muted")}>{p.tagline}</p>
              <div className="mt-4">
                <div className="flex flex-wrap items-baseline gap-x-1"><span className={cn("text-[11px] font-bold", dark ? "text-brand-mint" : "text-muted")}>KES</span><span className="text-[clamp(27px,2.3vw,36px)] font-extrabold leading-none tracking-[-0.055em] tabular-nums">{monthly.toLocaleString("en-KE")}</span></div>
                <p className={cn("mt-2 min-h-[42px] text-[11px] leading-relaxed", dark ? "text-brand-mint" : "text-muted")}>{p.id === "free" ? "Free forever" : period === "monthly" ? "per month · billed monthly" : `per month · KES ${total.toLocaleString("en-KE")} billed every ${per.months} months`}</p>
                {p.id !== "free" && per.discount > 0 && <p className={cn("text-[11px] font-bold", dark ? "text-[#ffc8b2]" : "text-brand-deep")}>Save KES {((p.monthly ?? 0) * per.months - total).toLocaleString("en-KE")}</p>}
              </div>
              <form action={action} className="mt-4" onSubmit={() => setChosen(p.id)}>
                <input type="hidden" name="plan" value={p.id} />
                <input type="hidden" name="period" value={period} />
                <input type="hidden" name="quotedAmount" value={total} />
                {p.id === "free" ? <Link href={hasCompany ? "/dashboard/company" : "/get-listed"} className={cta}>{isCurrent ? "Current plan" : hasCompany ? "Your dashboard" : "Get listed free"}</Link>
                : !signedIn ? <Link href="/login?next=/pricing" className={cta}>Choose {p.name}</Link>
                : !hasCompany ? <Link href="/get-listed" className={cta}>List your business first</Link>
                : <button disabled={pending || isCurrent} className={cta}>{pending && chosen === p.id && <Loader2 className="size-4 animate-spin" />}{isCurrent ? "Current plan" : `Choose ${p.name}`}</button>}
              </form>
              <div className={cn("my-5 border-t", dark ? "border-white/15" : "border-line")} />
              <p className={cn("mb-3 text-[11px] font-extrabold uppercase tracking-wider", dark ? "text-[#ffc8b2]" : "text-brand-deep")}>What’s included</p>
              <ul className="space-y-3 text-xs leading-relaxed">
                {p.features.map((f) => <li key={f} className="flex items-start gap-2"><span className={cn("grid size-4 shrink-0 place-items-center rounded-full", dark ? "bg-white/10 text-[#ffc8b2]" : gold ? "bg-accent-soft text-accent-dark" : "bg-brand-mint text-brand-deep")}><Check className="size-3" /></span>{f}</li>)}
                {p.missing?.map((f) => <li key={f} className="flex gap-2 text-muted"><X className="mt-0.5 size-4 shrink-0 text-muted" />{f}</li>)}
              </ul>
            </article>
          );
        })}
      </div>
      <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-relaxed text-muted">All prices in Kenyan shillings. Featured placement depends on available inventory and staff-managed ordering. Paid membership does not guarantee bookings or search engine rankings.</p>
    </section>
  );
}
