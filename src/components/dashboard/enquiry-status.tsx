"use client";
import { useTransition } from "react";
import { setEnquiryStatus } from "@/app/actions/enquiries-admin";
import { cn } from "@/lib/utils";

const tone: Record<string, string> = { new: "bg-[#fff3dc] text-[#8a5a00]", replied: "bg-brand-mint text-brand", closed: "bg-[#eef0f2] text-[#5d6b7a]" };

/** Change an enquiry's status straight from the list. */
export function StatusSelect({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Status"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => {
        const fd = new FormData();
        fd.set("id", id);
        fd.set("status", e.target.value);
        start(() => setEnquiryStatus(fd));
      }}
      className={cn("h-8 rounded-lg border-0 px-2 text-xs font-bold capitalize", tone[status] ?? tone.new, pending && "opacity-60")}
    >
      <option value="new">New</option>
      <option value="replied">Replied</option>
      <option value="closed">Closed</option>
    </select>
  );
}
