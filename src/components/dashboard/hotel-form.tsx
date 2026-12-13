"use client";
import { useActionState } from "react";
import { locationGroups } from "@/lib/locations";
import { Button } from "@/components/ui/button";
import { saveHotel } from "@/app/actions/dashboard";
import { FormNotice, ImageUpload, MultiImageUpload, SelectField, TextField } from "./fields";
import { HOTEL_TYPES } from "@/lib/constants";
import type { Hotel, Location } from "@/lib/types";
import { RichEditor } from "@/components/editor/rich-editor";
import { RoomRepeater } from "./room-repeater";
import { ChoicePicker } from "./choice-picker";
import { HOTEL_AMENITY_GROUPS } from "@/lib/choices";
import { Sparkles } from "@/lib/icons";

export type AdminTarget = { companies: { id: string; name: string }[]; companyId?: string | null };

export function HotelForm({ h, locations, userId, admin }: { h: Hotel | null; locations: Location[]; userId: string; admin?: AdminTarget }) {
  const [state, action, pending] = useActionState(saveHotel, undefined);
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {h && <input type="hidden" name="id" value={h.id} />}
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
          <TextField name="name" label="Property name" required defaultValue={h?.name} state={state} className="md:col-span-3" />
          <SelectField name="hotelType" label="Type" defaultValue={h?.hotel_type ?? "Hotel"} state={state} options={HOTEL_TYPES.map((t) => [t, t] as [string, string])} />
          <SelectField name="starRating" label="Star rating" defaultValue={h?.star_rating ?? ""} state={state} options={[["", "Not rated"], ["1", "1 star"], ["2", "2 stars"], ["3", "3 stars"], ["4", "4 stars"], ["5", "5 stars"]]} />
          <TextField name="priceFrom" type="number" min={0} label="From (KSh per night)" placeholder="Cheapest room if blank" defaultValue={h?.price_from ?? ""} state={state} />
          <SelectField name="locationId" label="Location" defaultValue={h?.location_id ?? ""} state={state} options={[["", "Choose…"]]} groups={locationGroups(locations).map((g) => ({ label: g.label, options: g.options.map((o) => [o.id, o.label] as [number, string]) }))} />
          <TextField name="address" label="Address" defaultValue={h?.address ?? ""} state={state} className="md:col-span-2" />
          <TextField name="checkIn" label="Check-in" defaultValue={h?.check_in ?? ""} placeholder="14:00" state={state} />
          <TextField name="checkOut" label="Check-out" defaultValue={h?.check_out ?? ""} placeholder="10:00" state={state} />
        </div>
        <TextField name="summary" label="Short summary" defaultValue={h?.summary ?? ""} state={state} />
        <RichEditor name="description" label="Description" defaultValue={h?.description ?? ""} userId={userId} minHeight={240} error={state?.errors?.description?.[0]} />
        <h2 className="border-t border-line pt-5 font-extrabold">Booking contacts</h2>
        <p className="-mt-3 text-xs text-muted">Leave blank to use your company’s details. WhatsApp powers the “Book on WhatsApp” button.</p>
        <div className="grid gap-4 md:grid-cols-3">
          <TextField name="whatsapp" type="tel" label="WhatsApp" defaultValue={h?.whatsapp ?? ""} placeholder="+254 7…" state={state} />
          <TextField name="phone" type="tel" label="Phone" defaultValue={h?.phone ?? ""} state={state} />
          <TextField name="email" type="email" label="Reservations email" defaultValue={h?.email ?? ""} state={state} />
        </div>
      </div>
      <div className="space-y-5">
        <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <ImageUpload name="coverUrl" label="Cover photo" userId={userId} defaultValue={h?.cover_url} />
          <MultiImageUpload name="gallery" label="Gallery photos" userId={userId} defaultValue={h?.gallery ?? []} />
          <SelectField name="status" label="Visibility" defaultValue={h?.status ?? "draft"} state={state} options={[["draft", "Draft (hidden)"], ["published", "Published"]]} />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : h ? "Save property" : "Add property"}</Button>
      </div>
      <div id="rooms" className="scroll-mt-24 space-y-6 xl:col-span-2">
        <RoomRepeater defaultValue={h?.rooms ?? []} error={state?.errors?.rooms?.[0]} />
        <ChoicePicker
          name="amenities"
          title="Property amenities"
          subtitle="Tick everything guests can use. These power the amenity filters on the hotels page."
          icon={Sparkles}
          groups={HOTEL_AMENITY_GROUPS}
          defaultValue={h?.amenities ?? []}
          customLabel="Add custom amenity"
          customPlaceholder="e.g. Rooftop terrace"
          error={state?.errors?.amenities?.[0]}
        />
        <Button type="submit" className="w-full md:w-auto md:px-10" disabled={pending}>{pending ? "Saving…" : h ? "Save property" : "Add property"}</Button>
      </div>
    </form>
  );
}
