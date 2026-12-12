"use client";
import { useActionState, useState } from "react";
import { locationGroups } from "@/lib/locations";
import { Button } from "@/components/ui/button";
import { saveCompany } from "@/app/actions/dashboard";
import { AreaField, FormNotice, ImageUpload, SelectField, TextField } from "./fields";
import type { Category, Location } from "@/lib/types";
import { RichEditor } from "@/components/editor/rich-editor";

export type CompanyValues = {
  name?: string; tagline?: string | null; description?: string | null; category_id?: number | null; category_ids?: number[] | null; location_id?: number | null;
  address?: string | null; phone?: string | null; whatsapp?: string | null; email?: string | null; website?: string | null;
  licence_number?: string | null; services?: string[]; destinations?: string[]; logo_url?: string | null; cover_url?: string | null;
  lat?: number | null; lng?: number | null;
};

export function CompanyForm({ c, categories, locations, userId, defaultEmail, admin }: { c: CompanyValues | null; categories: Category[]; locations: Location[]; userId: string; defaultEmail: string; admin?: { companyId?: string } }) {
  const [state, action, pending] = useActionState(saveCompany, undefined);
  const [selected, setSelected] = useState<number[]>(() => [...new Set([...(c?.category_id ? [c.category_id] : []), ...(c?.category_ids ?? [])])]);
  const primary = selected[0];
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {admin && <input type="hidden" name="adminMode" value="1" />}
      {admin?.companyId && <input type="hidden" name="adminCompanyId" value={admin.companyId} />}
      <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
        <FormNotice state={state} />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="Company name" required defaultValue={c?.name} state={state} />
          <TextField name="tagline" label="Tagline" defaultValue={c?.tagline ?? ""} placeholder="e.g. Private safaris from Nairobi" state={state} />
          <fieldset className="md:col-span-2 rounded-xl border border-line p-4">
            <legend className="px-1 text-sm font-bold">Business categories</legend>
            <p className="mb-3 text-xs text-muted">Select all categories that apply to your business. Choose one selected category as your primary category.</p>
            <input type="hidden" name="categoryId" value={primary ?? ""} />
            <input type="hidden" name="additionalCategoryIds" value={selected.slice(1).join(",")} />
            <div className="grid gap-2 sm:grid-cols-2">
              {categories.map((cat) => <label key={cat.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line p-2.5 text-sm">
                <input type="checkbox" checked={selected.includes(cat.id)} onChange={(e) => setSelected((prev) => e.target.checked ? [...prev, cat.id] : prev.filter((id) => id !== cat.id))} className="size-4 accent-[#0d9482]" />
                <span>{cat.name}</span>
              </label>)}
            </div>
            {selected.length > 0 && <label className="mt-3 block text-sm font-semibold">Primary category
              <select value={primary} onChange={(e) => { const id = Number(e.target.value); setSelected((prev) => [id, ...prev.filter((x) => x !== id)]); }} className="mt-1 block w-full rounded-lg border border-line bg-white p-2 text-sm">
                {categories.filter((cat) => selected.includes(cat.id)).map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
            </label>}
            {(state?.errors?.categoryId?.[0] || state?.errors?.additionalCategoryIds?.[0]) && <p className="mt-2 text-xs text-accent">{state?.errors?.categoryId?.[0] ?? state?.errors?.additionalCategoryIds?.[0]}</p>}
          </fieldset>
          <SelectField name="locationId" label="Based in" defaultValue={c?.location_id ?? ""} state={state} options={[["", "Choose…"]]} groups={locationGroups(locations).map((g) => ({ label: g.label, options: g.options.map((o) => [o.id, o.label] as [number, string]) }))} />
        </div>
        <RichEditor name="description" label="About your company" defaultValue={c?.description ?? ""} userId={userId} minHeight={220} hint="What you do, how long you’ve operated, what makes your trips different." error={state?.errors?.description?.[0]} />
        <div className="grid gap-4 md:grid-cols-2">
          <AreaField name="services" label="Services (one per line)" rows={4} defaultValue={(c?.services ?? []).join("\n")} state={state} placeholder={"Private safaris\nAirport transfers"} />
          <AreaField name="destinations" label="Destinations (one per line)" rows={4} defaultValue={(c?.destinations ?? []).join("\n")} state={state} placeholder={"Maasai Mara\nAmboseli"} />
        </div>
        <h2 className="border-t border-line pt-5 font-extrabold">Contact details</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="email" type="email" label="Enquiries email" required={!admin} defaultValue={c?.email ?? defaultEmail} state={state} hint="Traveller enquiries are sent here." />
          <TextField name="phone" type="tel" label="Phone" defaultValue={c?.phone ?? ""} placeholder="+254 7…" state={state} />
          <TextField name="whatsapp" type="tel" label="WhatsApp" defaultValue={c?.whatsapp ?? ""} placeholder="+254 7…" state={state} />
          <TextField name="website" type="url" label="Website" defaultValue={c?.website ?? ""} placeholder="https://" state={state} />
          <TextField name="address" label="Street address" className="md:col-span-2" defaultValue={c?.address ?? ""} state={state} />
          <TextField name="lat" label="Latitude (optional)" inputMode="decimal" defaultValue={c?.lat ?? ""} placeholder="-1.2864" state={state} hint="Right-click your office on openstreetmap.org → “Show address” to copy it." />
          <TextField name="lng" label="Longitude (optional)" inputMode="decimal" defaultValue={c?.lng ?? ""} placeholder="36.8172" state={state} />
        </div>
        <h2 className="border-t border-line pt-5 font-extrabold">Licensing</h2>
        <TextField name="licenceNumber" label="Tourism Regulatory Authority licence number" defaultValue={c?.licence_number ?? ""} state={state} hint="Our team checks this before showing a “Licence checked” badge. Changing it removes the badge until it’s checked again." />
      </div>
      <div className="space-y-5">
        <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <ImageUpload name="logoUrl" label="Logo" userId={userId} defaultValue={c?.logo_url} aspect="aspect-square max-w-[160px]" />
          <ImageUpload name="coverUrl" label="Cover photo" userId={userId} defaultValue={c?.cover_url} />
        </div>
        <Button type="submit" className="w-full" disabled={pending || !selected.length}>{pending ? "Saving…" : c ? "Save profile" : "Create profile"}</Button>
      </div>
    </form>
  );
}
