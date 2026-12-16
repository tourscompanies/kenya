import { PaymentCheck } from "@/components/dashboard/paystack";
import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Badge } from "@/components/ui/badge";
import { reviewMembership } from "@/app/actions/plans";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { cn, formatDate, formatKes } from "@/lib/utils";
import { RowCheck, SelectAll } from "@/components/dashboard/bulk";
import { BulkReview } from "@/components/dashboard/bulk-review";

type Row = { id: string; plan: string; period: string; amount: number; status: string; starts_at: string | null; ends_at: string | null; payment_ref: string | null; created_at: string; complimentary: boolean; founding: boolean; referred_by: string | null; referral_bonus: boolean; company: { name: string; slug: string; phone: string | null; email: string | null } | null };

export default async function Memberships({ searchParams }: { searchParams: Promise<{ check?: string; status?: string; msg?: string }> }) {
  const v = await requirePerm("finance.view");
  const sp = await searchParams;
  const status = ["active", "expired", "cancelled"].includes(sp.status ?? "") ? sp.status! : "pending";
  const paymentQuery = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("memberships").select("id, plan, period, amount, status, starts_at, ends_at, payment_ref, created_at, complimentary, founding, referred_by, referral_bonus, company:companies!memberships_company_id_fkey(name, slug, phone, email)").eq("status", status).order("created_at", { ascending: status === "pending" }).limit(200);
  const rows = (data ?? []) as unknown as Row[];
  const canManage = v.permissions.has("finance.manage");
  return (
    <>
      <PageTitle title="Memberships" text="Plan requests from businesses. Confirm payment to switch a plan on; Featured placement and ranking update straight away." />
      {sp.msg && <p className="mb-4 rounded-lg bg-brand-mint p-3 text-sm font-semibold text-brand" role="status">{sp.msg}</p>}
      <div className="mb-4 flex gap-2">
        {["pending", "active", "expired", "cancelled"].map((s) => <Link prefetch={false} key={s} href={`?status=${s}`} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold capitalize", status === s ? "bg-brand text-white" : "bg-white text-muted")}>{s === "pending" ? "Waiting for payment" : s}</Link>)}
        <Link prefetch={false} href="/pricing" target="_blank" className="ml-auto self-center text-sm font-bold text-brand hover:underline">View pricing page ↗</Link>
      </div>
      <BulkReview kind="memberships" ops={canManage ? [
        ...(status === "pending" ? [{ op: "approve", label: "Paid · activate", confirm: "Activate {n} plans? Only do this once each payment has arrived." }] : []),
        ...(status === "pending" || status === "active" ? [{ op: "reject", label: "Cancel" }] : []),
        { op: "delete", label: "Delete", tone: "danger" as const, confirm: "Permanently delete {n} membership records?" },
      ] : []}>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8592a3]">{canManage && <th className="w-8 pb-3"><SelectAll /></th>}<th className="pb-3">Business</th><th className="pb-3">Plan</th><th className="pb-3">Amount</th><th className="pb-3">{status === "pending" ? "Requested" : "Period"}</th><th className="pb-3 text-right">{status === "pending" ? "Confirm payment" : ""}</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#eceef1] align-top">
                  {canManage && <td className="py-3.5"><RowCheck id={r.id} label={r.company?.name} /></td>}
                  <td className="py-3">{r.company ? <Link prefetch={false} href={`/companies/${r.company.slug}`} target="_blank" className="font-bold hover:text-brand">{r.company.name}</Link> : "—"}<span className="block text-xs text-muted">{r.company?.phone ?? ""}{r.company?.email ? ` · ${r.company.email}` : ""}</span></td>
                  <td className="py-3"><Badge variant={r.plan === "gold" ? "warning" : r.plan === "standard" ? "muted" : "solid"} className="capitalize">{r.plan}</Badge><span className="block pt-1 text-xs capitalize text-muted">{r.period.replace("_", " ")}</span>{r.founding && <span className="block text-xs font-bold text-accent-dark">Founding Member</span>}{r.referred_by && <span className="block text-xs text-muted">Referred{r.referral_bonus ? " · +1 month added" : ""}</span>}</td>
                  <td className="py-3 font-bold">{r.complimentary ? <span className="text-[#7a4ad8]">Complimentary</span> : formatKes(r.amount)}{r.status === "pending" && <PaymentCheck kind="plan" id={r.id} amount={r.amount} check={paymentQuery.check} />}</td>
                  <td className="py-3 text-xs">{status === "pending" ? formatDate(r.created_at.slice(0, 10)) : <>{r.starts_at ? formatDate(r.starts_at.slice(0, 10)) : "—"} → {r.ends_at ? formatDate(r.ends_at.slice(0, 10)) : "lifetime"}{r.payment_ref && <span className="block text-muted">Ref {r.payment_ref}</span>}</>}</td>
                  <td className="py-3 text-right">
                    {canManage && r.status === "pending" && (
                      <form action={reviewMembership} className="flex justify-end gap-1.5">
                        <input type="hidden" name="id" value={r.id} />
                        <input name="ref" placeholder="M-Pesa / bank ref" className="h-8 w-40 rounded-md border border-line px-2 text-xs" />
                        <button name="op" value="activate" className="h-8 rounded-md bg-brand px-3 text-xs font-bold text-white">Paid · activate</button>
                        <button name="op" value="cancel" className="h-8 rounded-md border border-line px-3 text-xs font-bold text-accent">Cancel</button>
                      </form>
                    )}
                    {canManage && r.status === "active" && (
                      <form action={reviewMembership}><input type="hidden" name="id" value={r.id} /><button name="op" value="cancel" className="h-8 rounded-md border border-line px-3 text-xs font-bold text-accent">Cancel plan</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="py-8 text-center text-sm text-muted">Nothing here yet.</p>}
        </div>
      </Panel>
      </BulkReview>
    </>
  );
}
