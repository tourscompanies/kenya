import { paystackReady } from "@/lib/paystack-key";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/viewer";
import { FOUNDING_FEATURES, FOUNDING_PRICE, PLANS, PERIODS, priceFor } from "@/lib/plans";
import { formatKes } from "@/lib/utils";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Membership checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function MembershipCheckout({ searchParams }: { searchParams: Promise<{ plan?: string; period?: string; founding?: string }> }) {
  const sp = await searchParams;
  const plan = PLANS.find(p => p.id === sp.plan && p.id !== "free" && p.id !== "lifetime");
  const period = PERIODS.find(p => p.id === sp.period);
  if (!plan || !period) redirect("/pricing");
  const v = await getViewer();
  const founding = sp.founding === "1" && plan.id === "gold" && period.id === "yearly";
  const returnPath = `/pricing/checkout?plan=${plan.id}&period=${period.id}${founding ? "&founding=1" : ""}`;
  if (!v) redirect(`/login?next=${encodeURIComponent(returnPath)}`);
  const amount = founding ? FOUNDING_PRICE : priceFor(plan.id, period.id);
  return (
    <section className="wrap min-w-0 py-10 sm:py-16">
      <div className="mx-auto max-w-[850px]">
        <Link href="/pricing#plans" className="text-sm font-bold text-brand hover:underline">← Back to pricing</Link>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-brand-deep">Membership checkout</h1>
        <p className="mt-2 text-sm text-muted">Review your membership before proceeding to payment.</p>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-white p-5 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-wider text-brand">Order summary</p>
            <h2 className="mt-3 text-xl font-bold">{founding ? "Founding Member · Gold for 12 months" : `${plan.name} membership`}</h2>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Billing period</dt><dd className="font-semibold">{period.label}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Business</dt><dd className="break-words text-right font-semibold">{v.company?.name ?? "Not linked yet"}</dd></div>
              <div className="flex justify-between gap-3 border-t border-line pt-4"><dt className="font-bold">Total payable</dt><dd className="text-lg font-extrabold text-brand-deep">{formatKes(amount)}</dd></div>
            </dl>
            <ul className="mt-5 space-y-2 text-xs text-muted">{(founding ? FOUNDING_FEATURES : plan.features).map(f => <li key={f}>✓ {f}</li>)}</ul>
          </div>
          <div className="rounded-2xl border border-line bg-white p-5 sm:p-7">
            {v.company ? <>
              <h2 className="text-lg font-bold">Payment details</h2>
              <p className="mt-2 break-all text-sm text-muted">Account: {v.email}</p>
              <CheckoutForm plan={plan.id} period={period.id} founding={founding} amount={amount} onlinePayment={paystackReady()} />
            </> : <>
              <h2 className="text-lg font-bold">Link your business</h2>
              <p className="mt-2 text-sm text-muted">Your plan is selected. Before payment, create a business listing, claim an existing listing or ask our team to assign it to your account. Membership benefits must be linked to a business.</p>
              <div className="mt-5 grid gap-3">
                <Link href="/get-listed" className="flex min-h-12 items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white">Create a business listing</Link>
                <Link href="/companies" className="flex min-h-12 items-center justify-center rounded-xl border border-line px-4 text-sm font-bold text-brand">Find and claim my business</Link>
                <Link href="/contact-us" className="text-center text-sm font-semibold text-brand underline">Contact our team</Link>
                <Link href={returnPath} className="text-center text-sm font-semibold text-brand underline">Refresh after linking your business</Link>
              </div>
              <p className="mt-4 text-xs text-muted">No payment has been taken. Keep this checkout URL to return to your selection.</p>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}
