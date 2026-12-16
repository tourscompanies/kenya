import Link from "next/link";
import { PaymentCheck } from "@/components/dashboard/paystack";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { reviewPromotion } from "@/app/actions/promotions";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { cn, formatDate, formatKes, formatRange } from "@/lib/utils";

type Row = { id: string; weeks: number; amount: number; status: string; ends_at: string | null; payment_ref: string | null; created_at: string;
  company: { name: string; phone: string | null } | null; departure: { start_date: string; end_date: string; package: { title: string; slug: string } | null } | null };

export default async function Promotions({ searchParams }: { searchParams: Promise<{ status?: string; msg?: string; check?: string }> }) {
  const v = await requirePerm("finance.view");
  const sp = await searchParams;
  const status = ["active", "expired", "cancelled"].includes(sp.status ?? "") ? sp.status! : "pending";
  const supabase = await createClient();
  const { data } = await supabase.from("departure_promotions")
    .select("id, weeks, amount, status, ends_at, payment_ref, created_at, company:companies(name, phone), departure:departures(start_date, end_date, package:packages(title, slug))")
    .eq("status", status).order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []) as unknown as Row[];
  const canManage = v.permissions.has("finance.manage");
  return (
    <>
      <PageTitle title="Featured departures" text="Operators pay KSh 500 a week to pin a group safari or hike date first on /group-safaris or /hikes. Confirm payment to switch it on." />
      {sp.msg && <p className="mb-4 rounded-lg bg-brand-mint p-3 text-sm font-semibold text-brand" role="status">{sp.msg}</p>}
      <div className="mb-4 flex gap-2">
        {["pending", "active", "expired", "cancelled"].map((s) => <Link prefetch={false} key={s} href={`?status=${s}`} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold capitalize", status === s ? "bg-brand text-white" : "bg-white text-muted")}>{s === "pending" ? "Waiting for payment" : s}</Link>)}
      </div>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8592a3]"><th className="pb-3">Business</th><th className="pb-3">Departure</th><th className="pb-3">Amount</th><th className="pb-3">{status === "active" ? "Until" : "Requested"}</th><th className="pb-3 text-right" /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#eceef1] align-top">
                  <td className="py-3 font-bold">{r.company?.name ?? "—"}<span className="block text-xs font-normal text-muted">{r.company?.phone}</span></td>
                  <td className="py-3">{r.departure?.package ? <Link prefetch={false} href={`/packages/${r.departure.package.slug}`} target="_blank" className="font-semibold hover:text-brand">{r.departure.package.title}</Link> : "—"}<span className="block text-xs text-muted">{r.departure ? formatRange(r.departure.start_date, r.departure.end_date) : ""}</span></td>
                  <td className="py-3 font-bold">{formatKes(r.amount)}<span className="block text-xs font-normal text-muted">{r.weeks} week{r.weeks === 1 ? "" : "s"}</span>{r.status === "pending" && <PaymentCheck kind="promo" id={r.id} amount={r.amount} check={sp.check} />}</td>
                  <td className="py-3 text-xs">{status === "active" && r.ends_at ? formatDate(r.ends_at.slice(0, 10)) : formatDate(r.created_at.slice(0, 10))}{r.payment_ref && <span className="block text-muted">Ref {r.payment_ref}</span>}</td>
                  <td className="py-3 text-right">
                    {canManage && (r.status === "pending" || r.status === "active") && (
                      <form action={reviewPromotion} className="flex justify-end gap-1.5">
                        <input type="hidden" name="id" value={r.id} />
                        {r.status === "pending" && <><input name="ref" placeholder="M-Pesa / Paystack ref" className="h-8 w-40 rounded-md border border-line px-2 text-xs" /><button name="op" value="activate" className="h-8 rounded-md bg-brand px-3 text-xs font-bold text-white">Paid · feature</button></>}
                        <button name="op" value="cancel" className="h-8 rounded-md border border-line px-3 text-xs font-bold text-accent">Cancel</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="py-8 text-center text-sm text-muted">Nothing here yet.</p>}
        </div>
      </Panel>
    </>
  );
}
