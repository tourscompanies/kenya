"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { saveCounty, saveExpert, savePartner } from "@/app/actions/admin";
import { AreaField, CheckField, FormNotice, ImageUpload, SelectField, TextField } from "./fields";
import type { Expert, Partner } from "@/lib/types";

export function ExpertForm({ e, counties, userId }: { e: Expert | null; counties: { id: number; name: string }[]; userId: string }) {
  const [state, action, pending] = useActionState(saveExpert, undefined);
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_300px]">
      {e && <input type="hidden" name="id" value={e.id} />}
      <div className="space-y-4 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
        <FormNotice state={state} />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="Name" required defaultValue={e?.name} state={state} />
          <TextField name="title" label="Title" defaultValue={e?.title ?? ""} placeholder="Safari specialist" state={state} />
          <SelectField name="countyId" label="County" defaultValue={e?.county_id ?? ""} state={state} options={[["", "Choose…"], ...counties.map((c) => [c.id, c.name] as [number, string])]} />
          <TextField name="whatsapp" type="tel" label="WhatsApp number" defaultValue={e?.whatsapp ?? ""} placeholder="+254 7…" state={state} />
          <TextField name="phone" type="tel" label="Phone number" defaultValue={e?.phone ?? ""} state={state} />
          <TextField name="email" type="email" label="Email" defaultValue={e?.email ?? ""} state={state} />
        </div>
        <AreaField name="bio" label="Short bio" rows={3} defaultValue={e?.bio ?? ""} state={state} />
        <div className="grid gap-4 md:grid-cols-2">
          <AreaField name="specialties" label="Specialties (one per line)" rows={3} defaultValue={(e?.specialties ?? []).join("\n")} state={state} />
          <AreaField name="languages" label="Languages (one per line)" rows={3} defaultValue={(e?.languages ?? []).join("\n")} state={state} />
        </div>
        <div className="flex flex-wrap gap-6">
          <CheckField name="popular" label="Popular (shown first)" defaultChecked={e?.popular ?? true} />
          <CheckField name="active" label="Shown on the site" defaultChecked={e?.active ?? true} />
          <TextField name="sort" type="number" label="Order" defaultValue={e?.sort ?? 100} className="w-28" />
        </div>
      </div>
      <div className="space-y-5">
        <div className="rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]"><ImageUpload name="photoUrl" label="Photo" userId={userId} defaultValue={e?.photo_url} aspect="aspect-square max-w-[200px]" /></div>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : e ? "Save expert" : "Add expert"}</Button>
      </div>
    </form>
  );
}

export function PartnerForm({ p, userId }: { p: Partner | null; userId: string }) {
  const [state, action, pending] = useActionState(savePartner, undefined);
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_300px]">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="space-y-4 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
        <FormNotice state={state} />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="Name" required defaultValue={p?.name} state={state} />
          <SelectField name="kind" label="Group" defaultValue={p?.kind ?? "Partner"} state={state} options={[["Partner", "Partners"], ["Sponsor", "Sponsors"], ["Association", "Associations"], ["Media partner", "Media partners"]]} />
          <TextField name="website" type="url" label="Website" defaultValue={p?.website ?? ""} placeholder="https://" state={state} className="md:col-span-2" />
        </div>
        <AreaField name="description" label="Description" rows={3} defaultValue={p?.description ?? ""} state={state} />
        <div className="flex flex-wrap items-end gap-6">
          <CheckField name="active" label="Shown on the site" defaultChecked={p?.active ?? true} />
          <TextField name="sort" type="number" label="Order" defaultValue={p?.sort ?? 100} className="w-28" />
        </div>
        <p className="text-xs text-muted">Only list organisations that have agreed to appear as your partners.</p>
      </div>
      <div className="space-y-5">
        <div className="rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]"><ImageUpload name="logoUrl" label="Logo" userId={userId} defaultValue={p?.logo_url} aspect="aspect-[3/2]" /></div>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : p ? "Save partner" : "Add partner"}</Button>
      </div>
    </form>
  );
}

export function CountyForm({ c, userId }: { c: { id: number; name: string; image_url: string | null; description: string | null; featured: boolean; sort: number }; userId: string }) {
  const [state, action, pending] = useActionState(saveCounty, undefined);
  return (
    <form action={action} className="grid gap-4 rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d] md:grid-cols-[200px_1fr]">
      <input type="hidden" name="id" value={c.id} />
      <ImageUpload name="imageUrl" label={`${c.name} image`} userId={userId} defaultValue={c.image_url} aspect="aspect-[4/3]" />
      <div className="space-y-3">
        <FormNotice state={state} />
        <AreaField name="description" label="Short description" rows={2} defaultValue={c.description ?? ""} />
        <div className="flex flex-wrap items-end gap-5">
          <CheckField name="featured" label="Featured on homepage" defaultChecked={c.featured} />
          <TextField name="sort" type="number" label="Order" defaultValue={c.sort} className="w-24" />
          <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
        </div>
      </div>
    </form>
  );
}
