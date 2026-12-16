"use client";
import { useActionState } from "react";
import Link from "next/link";
import { requestPlan } from "@/app/actions/plans";
import { formatKes } from "@/lib/utils";

export function CheckoutForm({ plan, period, amount, onlinePayment, founding }: { plan: string; period: string; amount: number; onlinePayment: boolean; founding?: boolean }) {
  const [state, action, pending] = useActionState(requestPlan, undefined);
  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="period" value={period} />
      <input type="hidden" name="quotedAmount" value={amount} />
      {founding && <input type="hidden" name="founding" value="1" />}
      <p className="rounded-xl bg-brand-mint p-3 text-sm text-brand-deep">{onlinePayment ? "You will be redirected to Paystack’s secure checkout: pay with M-Pesa or card. Membership activation follows payment confirmation." : "Online checkout is currently unavailable. Submit a request and our team will provide payment instructions."}</p>
      {state?.message && <p role="status" className="rounded-lg border border-line p-3 text-sm">{state.message}</p>}
      <label className="flex items-start gap-2 text-xs text-muted"><input type="checkbox" required className="mt-0.5 accent-brand" /><span>I have reviewed the plan and amount and agree to the <Link href="/terms-and-conditions" className="text-brand underline">terms and conditions</Link>.</span></label>
      <button type="submit" disabled={pending || state?.ok} className="flex min-h-12 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-deep disabled:opacity-60">{pending ? "Preparing checkout…" : onlinePayment ? `Pay ${formatKes(amount)}` : "Request payment details"}</button>
      <Link href="/dashboard/company" className="block text-center text-sm font-semibold text-brand underline">Business dashboard</Link>
    </form>
  );
}
