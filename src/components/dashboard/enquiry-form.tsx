"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { saveEnquiry } from "@/app/actions/enquiries-admin";
import { AreaField, FormNotice, SelectField, TextField } from "./fields";

export type EnquiryRow = {
  id: string; company_id: string; kind: string; status: string; name: string; email: string; phone: string | null;
  travel_date: string | null; travellers: number | null; total: number | null; message: string | null;
};

export function EnquiryForm({ e, companies }: { e: EnquiryRow | null; companies: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveEnquiry, undefined);
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_300px]">
      {e && <input type="hidden" name="id" value={e.id} />}
      <div className="space-y-4 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
        <FormNotice state={state} />
        <SelectField name="companyId" label="Company" required defaultValue={e?.company_id ?? ""} state={state}
          options={[["", "Choose a company…"], ...companies.map((c) => [c.id, c.name] as [string, string])]} />
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="Traveller name" required defaultValue={e?.name} state={state} />
          <TextField name="email" type="email" label="Email" required defaultValue={e?.email} state={state} />
          <TextField name="phone" type="tel" label="Phone" defaultValue={e?.phone ?? ""} placeholder="+254 7…" state={state} />
          <TextField name="travelDate" type="date" label="Travel date" defaultValue={e?.travel_date ?? ""} state={state} />
          <TextField name="travellers" type="number" min={1} label="Travellers" defaultValue={e?.travellers ?? ""} state={state} />
          <TextField name="total" type="number" min={0} label="Quoted total (KSh)" defaultValue={e?.total ?? ""} state={state} />
        </div>
        <AreaField name="message" label="Message" rows={6} defaultValue={e?.message ?? ""} state={state} />
      </div>
      <div className="space-y-4">
        <div className="space-y-4 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]">
          <SelectField name="kind" label="Type" defaultValue={e?.kind ?? "enquiry"} state={state} options={[["enquiry", "Enquiry"], ["booking", "Booking request"]]} />
          <SelectField name="status" label="Status" defaultValue={e?.status ?? "new"} state={state} options={[["new", "New"], ["replied", "Replied"], ["closed", "Closed"]]} />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : e ? "Save enquiry" : "Add enquiry"}</Button>
      </div>
    </form>
  );
}
