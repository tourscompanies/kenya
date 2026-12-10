"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { savePackage } from "@/app/actions/dashboard";
import { AreaField, FormNotice, ImageUpload, SelectField, TextField } from "./fields";
import type { ItineraryDay, Location, Suit } from "@/lib/types";

export type PackageValues = {
  id: string; title: string; summary: string | null; description: string | null; destination: string | null; location_id: number | null;
  travel_style: string | null; duration_days: number; duration_nights: number; price_from: number | null; group_size_max: number | null;
  highlights: string[]; inclusions: string[]; exclusions: string[]; good_to_know: string[]; suits: Suit[]; itinerary: ItineraryDay[];
  cover_url: string | null; status: "draft" | "published";
};

const styles = ["Wildlife Safari", "Beach Holiday", "Adventure", "Cultural", "Family Holiday", "Honeymoon", "Day Trip", "Mountain Climbing", "Business & Events"];

export function PackageForm({ p, locations, userId, companyApproved }: { p: PackageValues | null; locations: Location[]; userId: string; companyApproved: boolean }) {
  const [state, action, pending] = useActionState(savePackage, undefined);
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
        <FormNotice state={state} />
        <TextField name="title" label="Package title" required defaultValue={p?.title} placeholder="3-Day Maasai Mara Safari" state={state} />
        <TextField name="summary" label="Short summary" defaultValue={p?.summary ?? ""} placeholder="One sentence shown on listing cards" state={state} />
        <AreaField name="description" label="Description" rows={5} defaultValue={p?.description ?? ""} state={state} />
        <div className="grid gap-4 md:grid-cols-3">
          <TextField name="destination" label="Destination" defaultValue={p?.destination ?? ""} placeholder="Maasai Mara" state={state} />
          <SelectField name="locationId" label="Destination on map" defaultValue={p?.location_id ?? ""} state={state} options={[["", "None"], ...locations.map((l) => [l.id, l.name] as [number, string])]} />
          <SelectField name="travelStyle" label="Type of trip" defaultValue={p?.travel_style ?? ""} state={state} options={[["", "Choose…"], ...styles.map((s) => [s, s] as [string, string])]} />
          <TextField name="durationDays" type="number" min={1} label="Days" required defaultValue={p?.duration_days ?? 3} state={state} />
          <TextField name="durationNights" type="number" min={0} label="Nights" required defaultValue={p?.duration_nights ?? 2} state={state} />
          <TextField name="groupSizeMax" type="number" min={1} label="Max group size" defaultValue={p?.group_size_max ?? ""} state={state} />
          <TextField name="priceFrom" type="number" min={0} label="Price from (KSh, per person)" defaultValue={p?.price_from ?? ""} state={state} className="md:col-span-2" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <AreaField name="highlights" label="Highlights (one per line)" rows={4} defaultValue={(p?.highlights ?? []).join("\n")} state={state} />
          <AreaField name="goodToKnow" label="Good to know (one per line)" rows={4} defaultValue={(p?.good_to_know ?? []).join("\n")} state={state} />
          <AreaField name="inclusions" label="What’s included (one per line)" rows={5} defaultValue={(p?.inclusions ?? []).join("\n")} state={state} />
          <AreaField name="exclusions" label="Not included (one per line)" rows={5} defaultValue={(p?.exclusions ?? []).join("\n")} state={state} hint="Be clear about park fees, flights and tips." />
        </div>
        <AreaField name="itinerary" label="Itinerary (one day per line, “Title: what happens”)" rows={5} defaultValue={(p?.itinerary ?? []).map((d) => `${d.title}: ${d.text}`).join("\n")} state={state} placeholder={"Nairobi to the Mara: Morning pick-up, arrive for lunch and an evening game drive.\nFull day in the reserve: …"} />
        <AreaField name="suits" label="Who it suits (one per line, “Who: why”)" rows={3} defaultValue={(p?.suits ?? []).map((s) => (s.text ? `${s.title}: ${s.text}` : s.title)).join("\n")} state={state} placeholder="First-time visitors: A compact way to see the Mara." />
      </div>
      <div className="space-y-5">
        <div className="space-y-5 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <ImageUpload name="coverUrl" label="Cover photo" userId={userId} defaultValue={p?.cover_url} />
          <SelectField name="status" label="Visibility" defaultValue={p?.status ?? "draft"} state={state} options={[["draft", "Draft (hidden)"], ["published", "Published"]]} hint={companyApproved ? undefined : "Published packages appear once your company is approved."} />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : p ? "Save package" : "Create package"}</Button>
      </div>
    </form>
  );
}
