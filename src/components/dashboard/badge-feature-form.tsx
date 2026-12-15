"use client";

import { useActionState } from "react";
import { saveBadgeFeature } from "@/app/actions/badge-feature";

export function BadgeFeatureForm({ id, feature }: { id: string; feature: { backlink_url: string; expires_at: string } | null }) {
  const [state, action, pending] = useActionState(saveBadgeFeature, {});
  const active = feature && new Date(feature.expires_at).getTime() > Date.now();
  return (
    <section className="mb-5 rounded-xl bg-white p-5 shadow-sm">
      <h2 className="font-extrabold">Badge partner placement</h2>
      <p className="mt-1 text-sm text-muted">Review the company’s public badge and link before granting one month of featured placement.</p>
      {state.message && <p role="status" className="mt-2 text-sm font-semibold">{state.message}</p>}
      <form action={action} className="mt-3 space-y-3">
        <input type="hidden" name="companyId" value={id} />
        {active ? <>
          <p className="break-all text-sm">Reviewed page: {feature.backlink_url}</p>
          <p className="text-sm">Active until {new Date(feature.expires_at).toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi" })}</p>
          <button name="op" value="remove" disabled={pending} className="rounded-lg border border-line px-4 py-2 font-bold">End placement</button>
        </> : <>
          <label className="block text-sm font-bold">Public page containing the badge
            <input name="backlink" type="url" required placeholder="https://company.co.ke/" className="mt-1 block w-full rounded-lg border border-line p-2 font-normal" />
          </label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="reviewed" required /> I checked that the badge is visible and links to our site with sponsored or nofollow qualification.</label>
          <button name="op" value="grant" disabled={pending} className="rounded-lg bg-brand px-4 py-2 font-bold text-white">Feature for one month</button>
        </>}
      </form>
    </section>
  );
}
