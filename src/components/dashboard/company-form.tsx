"use client";
import { useState, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { locationGroups } from "@/lib/locations";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/app/actions/dashboard";
import { AreaField, FormNotice, ImageUpload, SelectField, TextField } from "./fields";
import type { Category, Location } from "@/lib/types";
import { RichEditor } from "@/components/editor/rich-editor";

export type CompanyValues = {
  name?: string; tagline?: string | null; description?: string | null; category_id?: number | null; location_id?: number | null;
  address?: string | null; phone?: string | null; whatsapp?: string | null; email?: string | null; website?: string | null;
  licence_number?: string | null; services?: string[]; destinations?: string[]; logo_url?: string | null; cover_url?: string | null;
  lat?: number | null; lng?: number | null;
};

export function CompanyForm({ c, categories, locations, userId, defaultEmail, admin }: { c: CompanyValues | null; categories: Category[]; locations: Location[]; userId: string; defaultEmail: string; admin?: { companyId?: string } }) {
  const [state, setState] = useState<FormState>(undefined);
  const [pending, setPending] = useState(false);
  const [uploads, setUploads] = useState<Record<string, boolean>>({});
  const uploading = Object.values(uploads).some(Boolean);
  const saving = useRef(false);
  const router = useRouter();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving.current || uploading) return;
    saving.current = true;
    setPending(true);
    setState(undefined);
    const body = Object.fromEntries(Array.from(new FormData(e.currentTarget).entries()).filter(([, value]) => typeof value === "string"));
    try {
      const response = await fetch("/api/company/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result: FormState = await response.json();
      setState(result);
      if (result?.ok) {
        if (result.redirectTo) router.push(result.redirectTo);
        else router.refresh();
      }
    } catch {
      setState({ message: "Unable to save right now. Your edits remain in the form. Please try again." });
    } finally {
      saving.current = false;
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {admin && <input type="hidden" name="adminMode" value="1" />}
      {admin?.companyId && <input type="hidden" name="adminCompanyId" value={admin.companyId} />}
      <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
        <FormNotice state={state} />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="Company name" required defaultValue={c?.name} state={state} />
          <TextField name="tagline" label="Tagline" defaultValue={c?.tagline ?? ""} placeholder="e.g. Private safaris from Nairobi" state={state} />
          <SelectField name="categoryId" label="Main category" defaultValue={c?.category_id ?? ""} state={state} options={[["", "Choose…"], ...categories.map((x) => [x.id, x.name] as [number, string])]} />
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
          <ImageUpload name="logoUrl" label="Logo" userId={userId} defaultValue={c?.logo_url} aspect="aspect-square max-w-[160px]" onBusyChange={(busy) => setUploads((v) => ({ ...v, logo: busy }))} />
          <ImageUpload name="coverUrl" label="Cover photo" userId={userId} defaultValue={c?.cover_url} onBusyChange={(busy) => setUploads((v) => ({ ...v, cover: busy }))} />
        </div>
        <Button type="submit" className="w-full" disabled={pending || uploading}>{uploading ? "Uploading images…" : pending ? "Saving…" : c ? "Save profile" : "Create profile"}</Button>
      </div>
    </form>
  );
}
