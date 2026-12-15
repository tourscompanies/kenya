"use client";
import { useActionState, useEffect, useRef } from "react";
import { Plus } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { addDeparture } from "@/app/actions/dashboard";
import { FormNotice, TextField } from "./fields";

export function DepartureForm({ packageId, days, groupSize }: { packageId: string; days: number; groupSize: number | null }) {
  const [state, action, pending] = useActionState(addDeparture, undefined);
  const ref = useRef<HTMLFormElement>(null);
  const endRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3">
      <input type="hidden" name="packageId" value={packageId} />
      <FormNotice state={state} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <TextField
          name="startDate"
          type="date"
          label="Start"
          required
          state={state}
          onChange={(e) => {
            if (!endRef.current || !e.target.value) return;
            const d = new Date(e.target.value + "T00:00:00Z");
            d.setUTCDate(d.getUTCDate() + Math.max(0, days - 1));
            endRef.current.value = d.toISOString().slice(0, 10);
          }}
        />
        <TextField ref={endRef} name="endDate" type="date" label="End" required state={state} />
        <TextField name="seatsTotal" type="number" min={0} label="Total places" required defaultValue={groupSize ?? 10} state={state}
          onChange={(e) => { const left = e.currentTarget.form?.elements.namedItem("seatsLeft") as HTMLInputElement | null; if (left && Number(left.value) > Number(e.target.value)) left.value = e.target.value; }} />
        <TextField name="seatsLeft" type="number" min={0} label="Places left to book" required defaultValue={groupSize ?? 10} state={state} />
        <TextField name="price" type="number" min={0} label="Price (optional)" placeholder="Uses ‘from’ price" state={state} />
      </div>
      <p className="text-xs text-muted">Travellers see “Places left to book” on the calendar: 3 or fewer shows as “Three places left” in orange, 0 shows as Sold out. Update it whenever you take a booking.</p>
      <Button type="submit" size="sm" disabled={pending}><Plus /> {pending ? "Adding…" : "Add departure"}</Button>
    </form>
  );
}
