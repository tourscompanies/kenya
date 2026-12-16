"use client";
import { DayPlanEditor } from "./day-plan-editor";
import { ItineraryTemplatePicker, type PickerCompany } from "./itinerary-template-picker";
import { useActionState } from "react";
import { locationGroups } from "@/lib/locations";
import { Button } from "@/components/ui/button";
import { savePackage } from "@/app/actions/dashboard";
import { AreaField, FormNotice, ImageUpload, MultiImageUpload, SelectField, TextField } from "./fields";
import { ChoicePicker } from "./choice-picker";
import { LANGUAGE_CHOICES, PACKAGE_EXCLUSION_GROUPS, PACKAGE_INCLUSION_GROUPS } from "@/lib/choices";
import { CheckCircle2, Languages, XCircle } from "@/lib/icons";
import { TRAVEL_STYLES, TRIP_TYPES } from "@/lib/constants";
import type { Extra, Faq, ItineraryDay, Location, Suit } from "@/lib/types";
import { RichEditor } from "@/components/editor/rich-editor";

export type AdminTarget = { companies: { id: string; name: string }[]; companyId?: string | null };

export type PackageValues = {
  id: string; title: string; summary: string | null; description: string | null; destination: string | null; location_id: number | null;
  travel_style: string | null; trip_type?: string | null; duration_days: number; duration_nights: number; price_from: number | null; group_size_max: number | null;
  highlights: string[]; inclusions: string[]; exclusions: string[]; good_to_know: string[]; suits: Suit[]; itinerary: ItineraryDay[];
  cover_url: string | null; status: "draft" | "published"; gallery: string[]; min_age: number | null; languages: string[];
  video_url: string | null; youth_price: number | null; child_price: number | null; deal_price?: number | null; deal_ends?: string | null; extras: Extra[]; faqs: Faq[];
  itinerary_template?: string | null; itinerary_primary?: string | null; itinerary_accent?: string | null; itinerary_images?: unknown; itinerary_route?: string[] | null; itinerary_map?: string | null;
};


export function PackageForm({ p, locations, userId, companyApproved, admin, company }: { p: PackageValues | null; locations: Location[]; userId: string; companyApproved: boolean; admin?: AdminTarget; company?: PickerCompany | null }) {
  const [state, action, pending] = useActionState(savePackage, undefined);
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {p && <input type="hidden" name="id" value={p.id} />}
      {admin && (
        <div className="xl:col-span-2 flex flex-wrap items-end gap-3 rounded-xl border border-dashed border-brand/40 bg-brand-mint/40 p-4">
          <input type="hidden" name="adminMode" value="1" />
          <SelectField name="adminCompanyId" label="Belongs to company" defaultValue={admin.companyId ?? ""} options={[["", "Choose a company…"], ...admin.companies.map((c) => [c.id, c.name] as [string, string])]} className="min-w-[260px] flex-1" />
          <p className="pb-2 text-xs text-muted">Editing as staff. Changes are saved in the audit log.</p>
        </div>
      )}
      <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
        <FormNotice state={state} />
        <div className="rounded-xl border border-brand/20 bg-brand-mint/40 p-4 text-sm"><p className="font-bold text-brand-deep">Publish your tour on the public directory</p><p className="mt-1 text-muted">Add a travel style, main destination, itinerary and a clear cover photo. Save as a draft or select Published when ready.</p></div>
        <TextField name="title" label="Package title" required defaultValue={p?.title} placeholder="3-Day Maasai Mara Safari" state={state} />
        <TextField name="summary" label="Short summary" defaultValue={p?.summary ?? ""} placeholder="One sentence shown on listing cards" state={state} />
        <RichEditor name="description" label="Description" defaultValue={p?.description ?? ""} userId={userId} minHeight={260} error={state?.errors?.description?.[0]} />
        <div className="grid gap-4 md:grid-cols-3">
          <TextField name="destination" label="Destination" defaultValue={p?.destination ?? ""} placeholder="Maasai Mara" state={state} />
          <SelectField name="locationId" label="Destination and county" hint="Choose the main tour destination so your package appears in the correct county." defaultValue={p?.location_id ?? ""} state={state} options={[["", "None"]]} groups={locationGroups(locations).map((g) => ({ label: g.label, options: g.options.map((o) => [o.id, o.label] as [number, string]) }))} />
          <SelectField name="travelStyle" label="Travel style" hint="Used by the public travel style filter." defaultValue={p?.travel_style ?? ""} state={state} options={[["", "Choose…"], ...TRAVEL_STYLES.map((s) => [s, s] as [string, string])]} />
          <SelectField name="tripType" label="Trip type" hint="Group joining and hikes also appear on the Group Safaris and Hikes pages with your departure dates." defaultValue={p?.trip_type ?? "private"} state={state} options={TRIP_TYPES.map(([v, l]) => [v, l] as [string, string])} />
          <TextField name="durationDays" type="number" min={1} label="Days" required defaultValue={p?.duration_days ?? 3} state={state} />
          <TextField name="durationNights" type="number" min={0} label="Nights" required defaultValue={p?.duration_nights ?? 2} state={state} />
          <TextField name="groupSizeMax" type="number" min={1} label="Max group size" defaultValue={p?.group_size_max ?? ""} state={state} />
          <TextField name="priceFrom" type="number" min={0} label="Adult price (KSh)" defaultValue={p?.price_from ?? ""} state={state} />
          <TextField name="youthPrice" type="number" min={0} label="Youth price, 13–17 (optional)" defaultValue={p?.youth_price ?? ""} state={state} />
          <TextField name="childPrice" type="number" min={0} label="Child price (optional)" defaultValue={p?.child_price ?? ""} state={state} />
          <TextField name="minAge" type="number" min={0} label="Minimum age" defaultValue={p?.min_age ?? ""} state={state} />
          <TextField name="dealPrice" type="number" min={1} label="Deal price (optional)" hint="Shows the adult price crossed out with a Deal label." defaultValue={p?.deal_price ?? ""} state={state} />
          <TextField name="dealEnds" type="date" label="Deal ends (optional)" defaultValue={p?.deal_ends ?? ""} state={state} />
          <div className="md:col-span-3"><ChoicePicker name="languages" title="Guide languages" icon={Languages} groups={LANGUAGE_CHOICES} defaultValue={p?.languages ?? []} compact customLabel="Add language" customPlaceholder="e.g. Russian" /></div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <AreaField name="highlights" label="Highlights (one per line)" rows={4} defaultValue={(p?.highlights ?? []).join("\n")} state={state} />
          <AreaField name="goodToKnow" label="Good to know (one per line)" rows={4} defaultValue={(p?.good_to_know ?? []).join("\n")} state={state} />
          <div className="md:col-span-2"><ChoicePicker name="inclusions" title="What’s included" subtitle="Tick everything the price covers." icon={CheckCircle2} groups={PACKAGE_INCLUSION_GROUPS} defaultValue={p?.inclusions ?? []} customLabel="Add inclusion" customPlaceholder="e.g. Maasai Mara conservancy night, Sundowner" /></div>
          <div className="md:col-span-2"><ChoicePicker name="exclusions" title="Not included" subtitle="Be clear about park fees, flights and tips." icon={XCircle} groups={PACKAGE_EXCLUSION_GROUPS} defaultValue={p?.exclusions ?? []} compact customFirst customLabel="Add your own “not included” items" customPlaceholder="e.g. Camera fees, Balloon safari, Visa" /></div>
        </div>
        <DayPlanEditor defaultValue={p?.itinerary} />
        <ItineraryTemplatePicker defaultValue={p?.itinerary_template} defaultPrimary={p?.itinerary_primary} defaultAccent={p?.itinerary_accent} defaultImages={p?.itinerary_images} defaultRoute={p?.itinerary_route} defaultMap={p?.itinerary_map} company={company ?? (admin ? { name: admin.companies.find((c) => c.id === admin.companyId)?.name ?? "The company", logo_url: null, phone: null, email: null, whatsapp: null, website: null, licence_verified: false } : null)} />
        <AreaField name="extras" label="Optional extras (one per line, “Name: price: person or booking”)" rows={3} defaultValue={(p?.extras ?? []).map((e) => `${e.name}: ${e.price}: ${e.per}`).join("\n")} state={state} placeholder={"Hot-air balloon safari: 55000: person\nPrivate vehicle upgrade: 15000: booking"} hint="Travellers can tick these in the booking box; the total updates automatically." />
        <AreaField name="faqs" label="FAQ (one per line, “Question? Answer”)" rows={3} defaultValue={(p?.faqs ?? []).map((f) => `${f.q} ${f.a}`).join("\n")} state={state} placeholder="Are park fees included? No, they are paid separately." />
        <AreaField name="suits" label="Who it suits (one per line, “Who: why”)" rows={3} defaultValue={(p?.suits ?? []).map((s) => (s.text ? `${s.title}: ${s.text}` : s.title)).join("\n")} state={state} placeholder="First-time visitors: A compact way to see the Mara." />
      </div>
      <div className="space-y-5">
        <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <ImageUpload name="coverUrl" label="Cover photo" userId={userId} defaultValue={p?.cover_url} />
          <MultiImageUpload name="gallery" label="Gallery photos" userId={userId} defaultValue={p?.gallery ?? []} />
          <TextField name="videoUrl" type="url" label="Video link (optional)" defaultValue={p?.video_url ?? ""} placeholder="https://youtube.com/…" state={state} />
          <SelectField name="status" label="Visibility" defaultValue={p?.status ?? "draft"} state={state} options={[["draft", "Draft (hidden)"], ["published", "Published"]]} hint={companyApproved ? "Choose Published to display your package in the public directory." : "Published packages appear once your company is approved."} />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : p ? "Save package" : "Create package"}</Button>
      </div>
    </form>
  );
}
