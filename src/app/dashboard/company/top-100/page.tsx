import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { BidForm } from "@/components/dashboard/bid-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCategories, getCounties } from "@/lib/queries";
import { formatDate, formatKes } from "@/lib/utils";
import { companyKey } from "@/lib/preview";

export default async function MyBids() {
  const { supabase, user } = await getSessionProfile();
  const { data: company } = await supabase.from("companies").select("id, status, name").eq(...(await companyKey(user!.id))).maybeSingle();
  const [categories, counties] = await Promise.all([getCategories(), getCounties()]);
  const { data: bids } = company ? await supabase.from("rank_claims").select("*").eq("company_id", company.id).order("created_at", { ascending: false }) : { data: [] };
  const label = (scope: string, slug: string | null) =>
    scope === "overall" ? "Overall" : scope === "category" ? categories.find((c) => c.slug === slug)?.name ?? slug : `${counties.find((c) => c.slug === slug)?.name ?? slug} County`;
  const boards = Array.from(new Set((bids ?? []).filter((b) => b.status === "active").map((b) => `${b.scope}|${b.scope_slug ?? ""}`)));
  const places = await Promise.all(
    boards.map(async (k) => {
      const [scope, slug] = k.split("|");
      const { data } = await supabase.rpc("rank_board", { p_scope: scope, p_slug: slug || null, lim: 100 });
      const row = (data ?? []).find((r: { company_id: string }) => r.company_id === company?.id) as { place: number; amount: number } | undefined;
      return { scope, slug, place: row?.place, amount: row?.amount };
    }),
  );
  return (
    <>
      <PageTitle title="Top 100 bids" text="Bid to rank higher on the public Top 100 board. Your total on a board sets your position.">
        <Link href="/top-100-companies" target="_blank" className="text-sm font-bold text-brand hover:underline">View the board ↗</Link>
      </PageTitle>
      {!company || company.status !== "approved" ? (
        <Panel><p className="text-sm text-muted">Your company needs to be approved before it can bid.</p></Panel>
      ) : (
        <div className="space-y-6">
          {places.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {places.map((p) => (
                <div key={p.scope + p.slug} className="rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d]">
                  <p className="text-xs font-bold text-muted">{label(p.scope, p.slug || null)} board</p>
                  <p className="mt-1 text-3xl font-extrabold">#{p.place ?? "—"}</p>
                  <p className="text-sm text-muted">{formatKes(p.amount ?? 0)} total</p>
                </div>
              ))}
            </div>
          )}
          <Panel title="Place a bid">
            <BidForm categories={categories} counties={counties} />
            <p className="mt-3 text-xs text-muted">The minimum bid is KSh 100. Bids go live once payment is confirmed. Online payment via Paystack is coming soon; until then, our team will contact you to arrange payment.</p>
          </Panel>
          <Panel title="Your bids">
            {bids?.length ? (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="pb-3">Board</th><th className="pb-3">Amount</th><th className="pb-3">Placed</th><th className="pb-3">Status</th></tr></thead>
                <tbody>
                  {bids.map((b) => (
                    <tr key={b.id} className="border-t border-[#eceef1]">
                      <td className="py-3 font-bold">{label(b.scope, b.scope_slug)}</td>
                      <td className="py-3">{formatKes(b.amount)}</td>
                      <td className="py-3">{formatDate(b.created_at.slice(0, 10))}</td>
                      <td className="py-3"><Badge variant={b.status === "active" ? "default" : b.status === "pending" ? "warning" : "sample"}>{b.status === "active" ? "Live" : b.status === "pending" ? "Awaiting payment" : "Rejected"}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="text-sm text-muted">No bids yet.</p>}
          </Panel>
        </div>
      )}
    </>
  );
}
