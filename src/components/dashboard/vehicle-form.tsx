"use client";
import { useActionState } from "react";
import { locationGroups } from "@/lib/locations";
import { Button } from "@/components/ui/button";
import { saveVehicle } from "@/app/actions/dashboard";
import { CheckField, FormNotice, ImageUpload, MultiImageUpload, SelectField, TextField } from "./fields";
import { ChoicePicker } from "./choice-picker";
import { VEHICLE_FEATURE_GROUPS } from "@/lib/choices";
import { CarFront } from "@/lib/icons";
import { VEHICLE_TYPES } from "@/lib/constants";
import type { Location, Vehicle } from "@/lib/types";
import { RichEditor } from "@/components/editor/rich-editor";

export type AdminTarget = { companies: { id: string; name: string }[]; companyId?: string | null };

export function VehicleForm({ v, locations, userId, admin }: { v: Vehicle | null; locations: Location[]; userId: string; admin?: AdminTarget }) {
  const [state, action, pending] = useActionState(saveVehicle, undefined);
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {v && <input type="hidden" name="id" value={v.id} />}
      {admin && (
        <div className="xl:col-span-2 flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-brand/40 bg-brand-mint/40 p-4">
          <input type="hidden" name="adminMode" value="1" />
          <SelectField name="adminCompanyId" label="Belongs to company" defaultValue={admin.companyId ?? ""} options={[["", "Choose a company…"], ...admin.companies.map((c) => [c.id, c.name] as [string, string])]} className="min-w-[260px] flex-1" />
          <p className="pb-2 text-xs text-muted">Editing as staff. Changes are saved in the audit log.</p>
        </div>
      )}
      <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
        <FormNotice state={state} />
        <div className="grid gap-4 md:grid-cols-3">
          <TextField name="name" label="Vehicle name" required defaultValue={v?.name} placeholder="Toyota Land Cruiser 79" state={state} className="md:col-span-3" />
          <SelectField name="vehicleType" label="Type" defaultValue={v?.vehicle_type ?? VEHICLE_TYPES[0]} state={state} options={VEHICLE_TYPES.map((t) => [t, t] as [string, string])} />
          <TextField name="seats" type="number" min={1} label="Seats" defaultValue={v?.seats ?? ""} state={state} />
          <TextField name="dailyRate" type="number" min={0} label="From (KSh per day)" defaultValue={v?.daily_rate ?? ""} state={state} />
          <SelectField name="transmission" label="Gearbox" defaultValue={v?.transmission ?? ""} state={state} options={[["", "—"], ["Manual", "Manual"], ["Automatic", "Automatic"]]} />
          <SelectField name="fuel" label="Fuel" defaultValue={v?.fuel ?? ""} state={state} options={[["", "—"], ["Diesel", "Diesel"], ["Petrol", "Petrol"], ["Hybrid", "Hybrid"], ["Electric", "Electric"]]} />
          <SelectField name="locationId" label="Based in" defaultValue={v?.location_id ?? ""} state={state} options={[["", "Choose…"]]} groups={locationGroups(locations).map((g) => ({ label: g.label, options: g.options.map((o) => [o.id, o.label] as [number, string]) }))} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <CheckField name="withDriver" label="With driver" defaultChecked={v?.with_driver ?? true} />
          <CheckField name="selfDrive" label="Self-drive" defaultChecked={v?.self_drive ?? false} />
          <CheckField name="popUpRoof" label="Pop-up roof" defaultChecked={v?.pop_up_roof ?? false} />
        </div>
        <RichEditor name="description" label="Description" defaultValue={v?.description ?? ""} userId={userId} minHeight={200} error={state?.errors?.description?.[0]} />
        <ChoicePicker name="features" title="Vehicle features" subtitle="Tick what comes with this vehicle." icon={CarFront} groups={VEHICLE_FEATURE_GROUPS} defaultValue={v?.features ?? []} customLabel="Add feature" customPlaceholder="e.g. Roof rack" />
      </div>
      <div className="space-y-5">
        <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <ImageUpload name="coverUrl" label="Main photo" userId={userId} defaultValue={v?.cover_url} />
          <MultiImageUpload name="gallery" label="More photos" userId={userId} defaultValue={v?.gallery ?? []} />
          <SelectField name="status" label="Visibility" defaultValue={v?.status ?? "draft"} state={state} options={[["draft", "Draft (hidden)"], ["published", "Published"]]} />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : v ? "Save vehicle" : "Add vehicle"}</Button>
      </div>
    </form>
  );
}
