import Link from "next/link";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { requirePerm } from "@/lib/viewer";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { setShopOrderStatus } from "@/app/actions/shop";
import { createClient } from "@/lib/supabase/server";
import { checkShopPayment, type ShopPayState } from "@/lib/shop-pay";
import { cn, formatKes } from "@/lib/utils";

export const dynamic = "force-dynamic";
type Order = {
  id: string; reference: string; name: string; phone: string; email: string | null; delivery_method: string; area: string | null; address: string | null;
  notes: string | null; delivery_fee: number; items: { name: string; qty: number; unit: number }[]; amount: number; channel: "paystack" | "whatsapp"; status: string; staff_note: string | null; created_at: string;
};
const STATUSES = ["pending", "paid", "confirmed", "dispatched", "completed", "cancelled"];
const FILTERS: [string, string][] = [["open", "Open"], ["", "All"], ["completed", "Completed"], ["cancelled", "Cancelled"]];

export default async function ShopOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePerm("finance.view");
  const sp = await searchParams;
  const filter = sp.status ?? "open";
  let q = (await createClient()).from("shop_orders").select("*").order("created_at", { ascending: false }).limit(150);
  if (filter === "open") q = q.in("status", ["pending", "paid", "confirmed", "dispatched"]);
  else if (STATUSES.includes(filter)) q = q.eq("status", filter);
  const { data } = await q;
  const orders = (data ?? []) as Order[];

  // Ask Paystack about card/M-Pesa orders not yet marked paid (newest 8), so staff see the real state.
  const toCheck = orders.filter((o) => o.channel === "paystack" && o.status === "pending").slice(0, 8);
  const pay = new Map<string, ShopPayState>(await Promise.all(toCheck.map(async (o) => [o.id, await checkShopPayment(o.reference, o.amount)] as const)));

  return (
    <>
      <PageTitle title="Shop orders" text="Paystack orders show the live payment state from Paystack. Mark an order paid only when Paystack or your M-Pesa statement confirms it." />
      <nav className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map(([v, l]) => (
          <Link prefetch={false} key={v} href={v === "open" ? "/admin/shop/orders" : `/admin/shop/orders?status=${v || "all"}`}
            className={cn("rounded-full px-4 py-1.5 text-sm font-bold", (filter === v || (v === "" && filter === "all")) ? "bg-[#0d9482] text-white" : "bg-white ring-1 ring-[#e7ece5]")}>{l}</Link>
        ))}
      </nav>
      {orders.length === 0 ? <Panel><p className="py-6 text-center text-sm text-muted">No orders here yet.</p></Panel> : (
        <div className="grid gap-4">
          {orders.map((o) => {
            const p = pay.get(o.id);
            const phone = o.phone.replace(/\D/g, "");
            return (
              <Panel key={o.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-sm font-bold">{o.reference}</p>
                    <p className="mt-0.5 text-xs text-muted">{new Date(o.created_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" })}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="muted">{o.channel === "paystack" ? "Paystack" : "WhatsApp"}</Badge>
                    <Badge>{o.status}</Badge>
                    {p && <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", p.state === "paid" ? "bg-[#dcf5ea] text-[#066659]" : p.state === "failed" ? "bg-[#ffe9df] text-[#b83300]" : "bg-[#f1f3f5] text-[#5b6675]")}>
                      Paystack: {p.state === "paid" ? `paid${p.test ? " (test)" : ""}${p.channel ? ` via ${p.channel}` : ""}` : p.state === "failed" ? "not paid" : p.state === "pending" ? "waiting" : "could not check"}
                    </span>}
                  </div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_280px]">
                  <div className="text-sm">
                    <p className="font-bold">{o.name}</p>
                    <p><a href={`tel:+${phone}`} className="text-brand hover:underline">+{phone}</a>{o.email && <> · <a href={`mailto:${o.email}`} className="text-brand hover:underline">{o.email}</a></>}</p>
                    <p className="mt-1 text-muted">{o.delivery_method === "pickup" ? "Pickup" : `Delivery: ${[o.area, o.address].filter(Boolean).join(", ")}`}</p>
                    {o.notes && <p className="mt-1 rounded-lg bg-[#f7f8f5] p-2 text-[13px]">“{o.notes}”</p>}
                    <a href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${o.name.split(" ")[0]}, about your order ${o.reference}:`)}`} target="_blank" rel="noopener"
                      className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#178a45] hover:underline"><WhatsAppIcon className="size-4" />WhatsApp the customer</a>
                  </div>
                  <ul className="text-sm">
                    {o.items.map((i, n) => <li key={n} className="flex justify-between gap-3 py-0.5"><span>{i.qty} × {i.name}</span><span className="font-semibold">{formatKes(i.unit * i.qty)}</span></li>)}
                    {o.delivery_method === "delivery" && <li className="flex justify-between gap-3 py-0.5 text-muted"><span>Delivery</span><span>{o.delivery_fee ? formatKes(o.delivery_fee) : "Free"}</span></li>}
                    <li className="mt-1 flex justify-between border-t border-[#eceef1] pt-1.5 font-bold"><span>Total</span><span>{formatKes(o.amount)}</span></li>
                  </ul>
                  <form action={setShopOrderStatus} className="grid gap-2">
                    <input type="hidden" name="id" value={o.id} />
                    <select name="status" defaultValue={o.status} className="h-10 rounded-lg border border-[#dde3dc] bg-white px-2 text-sm font-semibold">
                      {STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
                    </select>
                    <textarea name="staffNote" rows={2} maxLength={600} defaultValue={o.staff_note ?? ""} placeholder="Staff note (delivery cost, rider…)" className="rounded-lg border border-[#dde3dc] p-2 text-sm" />
                    <button className="h-10 rounded-lg bg-[#0d9482] text-sm font-bold text-white hover:bg-[#0b7f70]">Update order</button>
                  </form>
                </div>
              </Panel>
            );
          })}
        </div>
      )}
    </>
  );
}
