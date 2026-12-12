"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { placeBid } from "@/app/actions/bids";
import { formatKes } from "@/lib/utils";

type Props = {
  scope: "overall" | "category" | "county";
  scopeSlug?: string;
  boardLabel: string;
  targetPlace: number;
  suggested: number;
  myTotal: number;
  canBid: boolean;
  signedIn: boolean;
};

export function ClaimWidget(p: Props) {
  const [amount, setAmount] = useState(Math.max(100, p.suggested));
  const [state, action, pending] = useActionState(placeBid, undefined);
  const step = amount >= 10000 ? 1000 : 100;
  return (
    <form action={action} id="claim" className="rounded-2xl border-2 border-brand bg-white p-5 text-ink shadow-soft md:p-6">
      <input type="hidden" name="scope" value={p.scope} />
      <input type="hidden" name="scopeSlug" value={p.scopeSlug ?? ""} />
      <input type="hidden" name="amount" value={amount} />
      <div className="flex items-center gap-2 text-sm font-bold text-brand"><Trophy className="size-4" /> {p.boardLabel}</div>
      <p className="mt-1 text-2xl font-extrabold">Claim #{p.targetPlace} for</p>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" onClick={() => setAmount((a) => Math.max(100, a - step))} className="grid size-11 place-items-center rounded-xl border border-line hover:bg-brand-mint" aria-label="Lower amount"><Minus className="size-4" /></button>
        <label className="flex h-11 flex-1 items-center rounded-xl border border-input px-3">
          <span className="text-sm font-bold text-muted">KSh</span>
          <input
            type="number"
            min={100}
            step={100}
            value={amount}
            onChange={(e) => setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
            className="w-full bg-transparent px-2 text-right text-xl font-extrabold outline-none"
            aria-label="Bid amount in shillings"
          />
        </label>
        <button type="button" onClick={() => setAmount((a) => a + step)} className="grid size-11 place-items-center rounded-xl border border-line hover:bg-brand-mint" aria-label="Raise amount"><Plus className="size-4" /></button>
      </div>
      {p.myTotal > 0 && <p className="mt-2 text-xs text-muted">You already have {formatKes(p.myTotal)} on this board. Your new total would be {formatKes(p.myTotal + amount)}.</p>}
      {state?.message && <p className={`mt-3 rounded-lg p-3 text-sm ${state.ok ? "bg-brand-mint text-brand-deep" : "bg-accent-soft text-[#b83300]"}`} role="status">{state.message}</p>}
      {p.canBid ? (
        <Button type="submit" variant="accent" size="lg" className="mt-4 w-full" disabled={pending || amount < 100}>{pending ? "Sending…" : "Claim rank"}</Button>
      ) : p.signedIn ? (
        <Button asChild variant="accent" size="lg" className="mt-4 w-full"><Link href="/dashboard/company/profile">Finish your company profile to bid</Link></Button>
      ) : (
        <Button asChild variant="accent" size="lg" className="mt-4 w-full"><Link href="/login?next=/top-100-companies">Sign in to claim a rank</Link></Button>
      )}
      <p className="mt-3 text-[11px] text-muted">Your total across all your bids on a board sets your rank. Bids go live once payment is confirmed. Online card and M-Pesa payment via Paystack is coming soon.</p>
    </form>
  );
}
