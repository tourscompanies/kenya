"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Check, Crown, Loader2, X } from "@/lib/icons";
import { requestPlan } from "@/app/actions/plans";
import { PERIODS, PLANS, priceFor, type Period } from "@/lib/plans";
import { cn } from "@/lib/utils";

export function PricingPlans({ signedIn, hasCompany, current }: { signedIn: boolean; hasCompany: boolean; current: string | null }) {
  const [period, setPeriod] = useState<Period>("monthly");
  const [state, action, pending] = useActionState(requestPlan, undefined);
  const [chosen, setChosen] = useState<string | null>(null);
  const per = PERIODS.find((p) => p.id === period)!;
  return (
    <section id="plans" className="wrap scroll-mt-24">
      <div className="mb-8 flex justify-center">
        <div className="inline-flex rounded-full border border-line bg-white p-1">
          {PERIODS.map((p) => (
            <button key={p.id} type="button" onClick={() => setPeriod(p.id)} className={cn("flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold transition", period === p.id ? "bg-[#14231a] text-white" : "text-muted hover:text-ink")}>
              {p.label}{p.discount > 0 && <span className={cn("rounded-full px-1.5 text-[11px] font-extrabold", period === p.id ? "bg-[#f4b400] text-[#3d2600]" : "bg-accent-soft text-accent")}>SAVE {Math.round(p.discount * 100)}%</span>}
            </button>
          ))}
        </div>
      </div>
      {state?.message && (
        <p className={cn("mx-auto mb-6 max-w-2xl rounded-xl p-4 text-center text-sm font-semibold", state.ok ? "bg-brand-mint text-brand-deep" : "bg-accent-soft text-[#b83300]")} role="status">
          {state.message} {state.needAuth && <Link href="/login?next=/pricing" className="underline">Sign in</Link>}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {PLANS.map((p) => {
          const lifetime = false;
          const total = p.id === "free" ? 0 : priceFor(p.id, lifetime ? "lifetime" : period);
          const monthly = p.id === "free" || lifetime ? null : Math.round(total / per.months);
          const isCurrent = current === p.name;
          return (
            <article key={p.id} className={cn("relative flex flex-col rounded-[22px] border bg-white p-6", p.highlight ? "border-accent shadow-[0_20px_44px_-26px_#ef4300]" : lifetime ? "border-[#f4b400]" : "border-line")}>
              {p.badge && <span className={cn("absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider", p.highlight ? "bg-accent text-white" : lifetime ? "bg-[#f4b400] text-[#3d2600]" : "bg-[#14231a] text-white")}>{p.badge}</span>}
              <h2 className="flex items-center gap-1.5 text-xl font-extrabold">{lifetime && <Crown className="size-5 text-[#e0a100]" />}{p.name}</h2>
              <p className="mt-0.5 min-h-10 text-sm text-muted">{p.tagline}</p>
              <p className="mt-4"><span className="text-xs font-bold text-muted">KES</span> <span className="text-4xl font-extrabold tracking-[-0.04em]">{(monthly ?? total).toLocaleString("en-KE")}</span></p>
              <p className="text-xs text-muted">{p.id === "free" ? "forever" : lifetime ? "one-time payment" : period === "monthly" ? "per month" : `per month · KES ${total.toLocaleString("en-KE")} billed every ${per.months} months`}</p>
              <form action={action} className="mt-5" onSubmit={() => setChosen(p.id)}>
                <input type="hidden" name="plan" value={p.id} />
                <input type="hidden" name="period" value={period} />
                <input type="hidden" name="quotedAmount" value={total} />
                {p.id === "free" ? (
                  <Link href={hasCompany ? "/dashboard/company" : "/get-listed"} className="flex h-11 items-center justify-center rounded-xl border border-line text-sm font-bold hover:border-brand">{isCurrent || hasCompany ? "Your current plan" : "Get listed free"}</Link>
                ) : !signedIn ? (
                  <Link href="/login?next=/pricing" className={cn("flex h-11 items-center justify-center rounded-xl text-sm font-bold text-white", p.highlight ? "bg-accent hover:bg-[#d23b00]" : "bg-[#14231a] hover:bg-black")}>{lifetime ? "Buy lifetime" : `Upgrade to ${p.name}`}</Link>
                ) : !hasCompany ? (
                  <Link href="/get-listed" className="flex h-11 items-center justify-center rounded-xl border border-line text-sm font-bold hover:border-brand">List your business first</Link>
                ) : (
                  <button disabled={pending || isCurrent} className={cn("flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white disabled:opacity-60", p.highlight ? "bg-accent hover:bg-[#d23b00]" : lifetime ? "bg-[linear-gradient(135deg,#f4b400,#e08a00)] text-[#3d2600]" : "bg-[#14231a] hover:bg-black")}>
                    {pending && chosen === p.id ? <Loader2 className="size-4 animate-spin" /> : null}
                    {isCurrent ? "Current plan" : lifetime ? "Buy lifetime" : `Upgrade to ${p.name}`}
                  </button>
                )}
              </form>
              <ul className="mt-5 space-y-2 text-sm">
                {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" />{f}</li>)}
                {p.missing?.map((f) => <li key={f} className="flex gap-2 text-muted"><X className="mt-0.5 size-4 shrink-0 text-[#b9c2bb]" />{f}</li>)}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
