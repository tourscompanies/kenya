import { Top100CreditEditor } from "@/components/dashboard/top100-credit-editor";
import { PaymentCheck } from "@/components/dashboard/paystack";
import { requirePerm } from "@/lib/viewer";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { setBidStatus } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate, formatKes } from "@/lib/utils";
import { RowCheck, SelectAll } from "@/components/dashboard/bulk";
import { BulkReview } from "@/components/dashboard/bulk-review";

export default async function AdminBids({ searchParams }: { searchParams: Promise<{ check?: string; status?: string }> }) {
  const viewer = await requirePerm("finance.view");
  const canEditCredit = viewer.permissions.has("finance.manage") || viewer.permissions.has("listings.feature");
  const { status = "pending" } = await searchParams;
  const paymentQuery = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("rank_claims").select("*, company:companies(name, slug, email, phone)").order("created_at", { ascending: false }).limit(200);
  if (["pending", "active", "rejected"].includes(status)) q = q.eq("status", status);
  const { data } = await q;
  return (
    <>
      <PageTitle title="Top 100 bids" text="Review genuine payments and edit active complimentary ranking credits. Ranking credits are not customer payments." />
      <Link prefetch={false} href="/admin/listing-order?kind=top100" className="mb-4 inline-flex rounded-lg border border-line bg-white px-4 py-2 text-sm font-bold">Arrange editorial Top 100 ↗</Link>
      <div className="mb-4 flex gap-2">
        {[["pending", "Awaiting payment"], ["active", "Live"], ["rejected", "Rejected"], ["all", "All"]].map(([v, l]) => (
          <Link prefetch={false} key={v} href={`?status=${v}`} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", status === v ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>
        ))}
      </div>
      <BulkReview kind="rank_claims" ops={[
        { op: "approve", label: "Confirm paid", confirm: "Confirm payment for {n} bids? They go live on the board." },
        { op: "reject", label: "Reject" },
        { op: "delete", label: "Delete", tone: "danger", confirm: "Permanently delete {n} bids?" },
      ]}>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="w-8 pb-3"><SelectAll /></th><th className="pb-3">Company</th><th className="pb-3">Board</th><th className="pb-3">Amount</th><th className="pb-3">Placed</th><th className="pb-3">Status</th><th className="pb-3 text-right">Action</th></tr></thead>
            <tbody>
              {(data ?? []).map((b) => {
                const c = b.company as { name: string; slug: string; email: string | null; phone: string | null } | null;
                return (
                  <tr key={b.id} className="border-t border-[#eceef1] align-top">
                    <td className="py-3.5"><RowCheck id={b.id} label={c?.name} /></td>
                    <td className="py-3"><strong>{c?.name}</strong><span className="block text-xs text-muted">{[c?.email, c?.phone].filter(Boolean).join(" · ")}</span></td>
                    <td className="py-3 capitalize">{b.scope}{b.scope_slug ? `: ${b.scope_slug}` : ""}</td>
                    <td className="py-3 font-bold">{formatKes(b.amount)}{b.status === "pending" && <PaymentCheck kind="bid" id={b.id} amount={b.amount} check={paymentQuery.check} />}{b.complimentary && <span className="block text-xs font-semibold text-[#7a4ad8]">Complimentary ranking credit</span>}{canEditCredit && b.complimentary && b.payment_provider === "complimentary" && b.status === "active" && <Top100CreditEditor key={`${b.id}-${b.amount}`} id={b.id} amount={Number(b.amount)} />}</td>
                    <td className="py-3">{formatDate(b.created_at.slice(0, 10))}</td>
                    <td className="py-3"><Badge variant={b.status === "active" ? "default" : b.status === "pending" ? "warning" : "sample"}>{b.status}</Badge>{b.payment_ref && <span className="block text-xs text-muted">Ref {b.payment_ref}</span>}</td>
                    <td className="py-3">
                      <form action={setBidStatus} className="flex flex-wrap justify-end gap-1.5">
                        <input type="hidden" name="id" value={b.id} />
                        {b.status !== "active" && <input name="paymentRef" placeholder="Payment ref" className="h-8 w-32 rounded-md border border-line px-2 text-xs" />}
                        {b.status !== "active" && <button name="status" value="active" className="rounded-md bg-brand px-2.5 py-1 text-xs font-bold text-white">Confirm paid</button>}
                        {b.status !== "rejected" && <button name="status" value="rejected" className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">Reject</button>}
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!data?.length && <p className="py-6 text-center text-sm text-muted">No bids here.</p>}
        </div>
      </Panel>
      </BulkReview>
    </>
  );
}
