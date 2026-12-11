"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitClaim } from "@/app/actions/claims";

export function ClaimForm({ companyId, slug, defaultName, defaultEmail }: { companyId: string; slug: string; defaultName: string; defaultEmail: string }) {
  const [state, action, pending] = useActionState(submitClaim, undefined);
  if (state?.ok) return <p className="rounded-xl bg-brand-mint p-4 text-sm font-semibold text-brand" role="status">Thanks. Your claim has been sent for review. We’ll notify you in your dashboard once it’s checked.</p>;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="slug" value={slug} />
      {state?.error && <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{state.error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor="fullName">Your full name</Label><Input id="fullName" name="fullName" defaultValue={defaultName} required /></div>
        <div><Label htmlFor="position">Your role</Label><Input id="position" name="position" placeholder="Owner, manager…" /></div>
        <div><Label htmlFor="phone">Phone</Label><Input id="phone" name="phone" type="tel" placeholder="07xx xxx xxx" required /></div>
        <div><Label htmlFor="email">Business email</Label><Input id="email" name="email" type="email" defaultValue={defaultEmail} required /></div>
      </div>
      <div>
        <Label htmlFor="evidence">How can we confirm you run this business?</Label>
        <textarea id="evidence" name="evidence" rows={4} maxLength={2000} placeholder="For example: your TRA licence number, business registration, or an email from the company website domain." className="w-full rounded-lg border border-input bg-white p-3 text-sm outline-none focus:border-brand" />
      </div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="confirm" required className="mt-1 accent-[#0d9482]" /> I confirm I’m authorised to manage this business’s listing.</label>
      <Button type="submit" disabled={pending} className="w-full">{pending ? "Sending…" : "Submit claim"}</Button>
    </form>
  );
}
