"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { requestVerification } from "@/app/actions/verification";
import { formatKes } from "@/lib/utils";
import { AreaField, MultiImageUpload, TextField } from "@/components/dashboard/fields";

export function VerificationForm({ userId, defaultName, price }: { userId: string; defaultName: string; price: number }) {
  const [state, action, pending] = useActionState(requestVerification, undefined);
  if (state?.ok) return <p className="rounded-lg bg-brand-mint p-4 text-sm text-brand-deep" role="status">{state.message}</p>;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="quotedAmount" value={price} />
      <p className="text-sm font-semibold">{price > 0 ? <>Annual document review fee: {formatKes(price)}</> : "Free for Founding Members: we still check your documents."}</p>
      {state?.message && <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{state.message}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <TextField name="contactName" label="Contact person" required defaultValue={defaultName} />
        <TextField name="registration" label="Business registration number" placeholder="e.g. PVT-ABC123" />
      </div>
      <MultiImageUpload name="documents" label="Documents (photos or scans)" userId={userId} max={8} />
      <AreaField name="note" label="Anything we should know? (optional)" rows={2} />
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">{pending ? "Sending…" : "Apply for the Verified badge"}</Button>
      <p className="text-xs text-muted">Documents are only seen by our verification team. The tick goes live once documents are checked and payment is confirmed.</p>
    </form>
  );
}
