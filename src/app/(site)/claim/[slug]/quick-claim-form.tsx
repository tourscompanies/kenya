"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { quickClaim } from "@/app/actions/claims";

/** One-tap claim: name and phone are filled in from the account and the listing; one button claims it. */
export function QuickClaimForm({ companyId, token, defaultName, defaultPhone }: { companyId: string; token: string; defaultName: string; defaultPhone: string }) {
  const [state, action, pending] = useActionState(quickClaim, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="token" value={token} />
      {state?.error && <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{state.error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="q-name">Your full name</Label><Input id="q-name" name="fullName" defaultValue={defaultName} autoComplete="name" required /></div>
        <div><Label htmlFor="q-phone">Phone</Label><Input id="q-phone" name="phone" type="tel" defaultValue={defaultPhone} autoComplete="tel" required /></div>
        <div className="sm:col-span-2"><Label htmlFor="q-role">Your role (optional)</Label><Input id="q-role" name="position" placeholder="Owner, manager…" /></div>
      </div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="confirm" required className="mt-1 accent-[#0d9482]" /> I run this business and I’m allowed to manage its listing.</label>
      <Button type="submit" disabled={pending} className="h-12 w-full text-[15px]">{pending ? "Claiming…" : "Claim my listing now"}</Button>
      <p className="text-xs text-muted">Free. Your listing moves to your dashboard straight away, where you can add packages, prices and departure dates.</p>
    </form>
  );
}
