import { PaymentCheck } from "@/components/dashboard/paystack";
import Link from "next/link";
import Image from "next/image";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Badge } from "@/components/ui/badge";
import { VerifiedTick } from "@/components/site/verified-tick";
import { reviewVerification } from "@/app/actions/verification";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { formatDate, formatKes } from "@/lib/utils";
import { RowCheck, SelectAll } from "@/components/dashboard/bulk";
import { BulkReview } from "@/components/dashboard/bulk-review";

type Row = {
  id: string; status: string; amount: number; documents: string[]; contact_name: string | null; registration_number: string | null; note: string | null;
  payment_ref: string | null; review_note: string | null; created_at: string; valid_until: string | null;
  company: { id: string; name: string; slug: string; phone: string | null; email: string | null; licence_number: string | null } | null;
};

export default async function AdminVerifications({ searchParams }: { searchParams: Promise<{ check?: string; status?: string; msg?: string }> }) {
  await requirePerm("companies.verify");
  const { status = "pending", msg } = await searchParams;
  const paymentQuery = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("verifications").select("*, company:companies(id, name, slug, phone, email, licence_number)").order("created_at", { ascending: false }).limit(100);
  if (status !== "all") q = q.eq("status", status);
  const { data } = await q;
  const rows = (data ?? []) as unknown as Row[];
  const input = "h-9 rounded-lg border border-line bg-white px-2.5 text-sm";
  return (
    <>
      <PageTitle title="Verified badges" text="Check documents, confirm payment, then approve. Approval shows the blue tick for 12 months." />
      {msg && <p className="mb-4 rounded-lg bg-brand-mint p-3 text-sm text-brand-deep" role="status">{msg}</p>}
      <div className="mb-4 flex gap-2">
        {["pending", "approved", "rejected", "all"].map((s) => (
          <Link prefetch={false} key={s} href={`/admin/verifications?status=${s}`} className={s === status ? "rounded-lg bg-brand px-3.5 py-1.5 text-sm font-bold capitalize text-white" : "rounded-lg bg-white px-3.5 py-1.5 text-sm font-bold capitalize text-muted"}>{s}</Link>
        ))}
      </div>
      <BulkReview kind="verifications" ops={[
        ...(status === "pending" ? [{ op: "approve", label: "Approve", confirm: "Approve {n} businesses? Each gets the blue tick for 12 months." }, { op: "reject", label: "Reject" }] : []),
        { op: "delete", label: "Delete", tone: "danger" as const, confirm: "Permanently delete {n} requests?" },
      ]}>
      <div className="space-y-4">
        {rows.length > 0 && <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all</p>}
        {rows.length === 0 && <Panel><p className="text-sm text-muted">Nothing here.</p></Panel>}
        {rows.map((r) => (
          <Panel key={r.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-lg font-bold"><RowCheck id={r.id} label={r.company?.name} /> {r.company?.name}{r.status === "approved" && <VerifiedTick size={18} />}</h2>
                <p className="text-sm text-muted">
                  {r.contact_name} · {r.company?.phone ?? "no phone"} · {r.company?.email ?? "no email"} · applied {formatDate(r.created_at.slice(0, 10))}
                </p>
                <p className="text-sm text-muted">Reg. no: {r.registration_number ?? "—"} · Licence on profile: {r.company?.licence_number ?? "—"} · Fee {formatKes(r.amount)}{r.status === "pending" && <PaymentCheck kind="verification" id={r.id} amount={r.amount} check={paymentQuery.check} />}</p>
                {r.note && <p className="mt-1 text-sm">“{r.note}”</p>}
              </div>
              <Badge variant={r.status === "approved" ? "default" : r.status === "pending" ? "warning" : "muted"} className="capitalize">{r.status}</Badge>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.documents.map((d, i) => (
                <a key={d} href={d} target="_blank" rel="noopener" className="relative block size-24 overflow-hidden rounded-lg border border-line" aria-label={`Document ${i + 1}`}>
                  <Image src={d} alt="" fill sizes="96px" className="object-cover" />
                </a>
              ))}
            </div>
            {r.status === "pending" ? (
              <form action={reviewVerification} className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <input type="hidden" name="id" value={r.id} />
                <input name="ref" placeholder="M-Pesa / payment reference" className={input + " w-56"} aria-label="Payment reference" />
                <input name="note" placeholder="Note to the business (optional)" className={input + " min-w-0 flex-1"} aria-label="Note" />
                <button name="op" value="approve" className="h-9 rounded-lg bg-brand px-4 text-sm font-bold text-white">Approve</button>
                <button name="op" value="reject" className="h-9 rounded-lg border border-line px-4 text-sm font-bold text-accent">Reject</button>
              </form>
            ) : (
              <p className="mt-3 text-xs text-muted">{r.payment_ref ? `Payment ref ${r.payment_ref}. ` : ""}{r.valid_until ? `Valid to ${formatDate(r.valid_until.slice(0, 10))}. ` : ""}{r.review_note ?? ""}</p>
            )}
          </Panel>
        ))}
      </div>
      </BulkReview>
    </>
  );
}
