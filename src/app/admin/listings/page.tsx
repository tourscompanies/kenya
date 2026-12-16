import Form from "next/form";
import Link from "next/link";
import { requirePerm } from "@/lib/viewer";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";
import { applyCompanyOp, toggleFeatured } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { cn, formatKes } from "@/lib/utils";

const tabs = {
  companies: ["Companies", "/companies", null, "name"],
  packages: ["Packages", "/packages", "price_from", "title"],
  hotels: ["Hotels", "/hotels", "price_from", "name"],
  vehicles: ["Car hire", "/car-hire", "daily_rate", "name"],
} as const;

export default async function AdminListings({ searchParams }: { searchParams: Promise<{ t?: string; q?: string; only?: string }> }) {
  await requirePerm("listings.feature");
  const sp = await searchParams;
  const table = (sp.t && sp.t in tabs ? sp.t : "packages") as keyof typeof tabs;
  const [, publicPath, priceCol, nameCol] = tabs[table];
  const supabase = await createClient();
  const cols = table === "companies" ? "id, slug, name, status, featured, is_sample, owner_id" : `id, slug, ${nameCol}, status, featured, is_sample, ${priceCol}, currency, company:companies(name, status)`;
  let q = supabase.from(table).select(cols).order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(300);
  const term = (sp.q ?? "").replace(/[%_,()*]/g, " ").trim().slice(0, 80);
  if (term) q = q.ilike(nameCol, `%${term}%`);
  if (sp.only === "1") q = q.eq("featured", true);
  const { data } = await q;
  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ t: table, q: sp.q, only: sp.only, ...patch })) if (v) p.set(k, v);
    return `?${p}`;
  };
  const isCo = table === "companies";
  return (
    <>
      <PageTitle title="Featured listings" text="Featured items come first in search results, carry a ★ Featured label and appear in the homepage and category “Featured” sections. Select several to feature them at once." />
      <Link prefetch={false} href="/admin/listing-order?kind=featured" className="mb-4 inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white">Arrange featured companies ↗</Link>
      <div className="mb-3 flex flex-wrap gap-2">
        {Object.entries(tabs).map(([k, [l]]) => (
          <Link prefetch={false} key={k} href={link({ t: k, q: undefined })} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", table === k ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>
        ))}
      </div>
      <Form action="/admin/listings" prefetch={false} className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 shadow-[0_2px_6px_#22303e0d]">
        <input type="hidden" name="t" value={table} />
        <input name="q" defaultValue={sp.q} placeholder="Search by name" aria-label="Search" className="h-9 w-60 rounded-lg border border-line px-2.5 text-sm" />
        <label className="flex items-center gap-1.5 text-sm font-semibold"><input type="checkbox" name="only" value="1" defaultChecked={sp.only === "1"} className="accent-[#0d9482]" /> Featured only</label>
        <button className="h-9 rounded-lg bg-brand px-4 text-sm font-bold text-white">Filter</button>
        {isCo && <span className="ml-auto text-xs text-muted">For Gold/Platinum plans, Top 100 places and badges, use <Link prefetch={false} href="/admin/companies" className="font-bold text-brand">All companies</Link>.</span>}
      </Form>
      <Bulk
        table={isCo ? undefined : table}
        run={isCo ? applyCompanyOp : undefined}
        ops={isCo
          ? [{ op: "feature", label: "★ Feature" }, { op: "unfeature", label: "Unfeature" }]
          : [{ op: "set:featured:true", label: "★ Feature" }, { op: "set:featured:false", label: "Unfeature" }, { op: "set:status:published", label: "Publish" }, { op: "set:status:draft", label: "Unpublish" }]}
      >
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="w-8 pb-3"><SelectAll /></th><th className="pb-3">Listing</th>{!isCo && <th className="pb-3">Company</th>}{!isCo && <th className="pb-3">Price</th>}<th className="pb-3">Status</th><th className="pb-3 text-right">Actions</th></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const co = r.company as { name: string; status: string } | null;
                  const live = isCo ? r.status === "approved" : r.status === "published" && co?.status === "approved";
                  return (
                    <tr key={r.id as string} className="border-t border-[#eceef1]">
                      <td className="py-3"><RowCheck id={r.id as string} label={r[nameCol] as string} /></td>
                      <td className="py-3"><strong>{r[nameCol] as string}</strong> {(r.is_sample as boolean) && <Badge variant="sample">Sample</Badge>} {(r.featured as boolean) && <Badge variant="solid" className="bg-[#f4b400] text-[#3d2600]">★ Featured</Badge>}</td>
                      {!isCo && <td className="py-3">{co?.name}{co?.status !== "approved" && <span className="block text-xs text-muted">company {co?.status}</span>}</td>}
                      {!isCo && <td className="py-3">{formatKes(r[priceCol!] as number | null, r.currency as string)}</td>}
                      <td className="py-3"><Badge variant={live ? "default" : "muted"}>{r.status as string}</Badge></td>
                      <td className="py-3">
                        {isCo ? (
                          <div className="flex justify-end gap-1.5">
                            <Link prefetch={false} href={`/admin/companies/${r.id as string}`} className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">Promote…</Link>
                            {live && <Link prefetch={false} href={`${publicPath}/${r.slug}`} target="_blank" className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">View ↗</Link>}
                          </div>
                        ) : (
                          <form action={toggleFeatured} className="flex justify-end gap-1.5">
                            <input type="hidden" name="table" value={table} />
                            <input type="hidden" name="id" value={r.id as string} />
                            <button name="op" value="feature" className={cn("rounded-md px-2.5 py-1 text-xs font-bold", r.featured ? "bg-[#0f4f46] text-white" : "border border-line")}>{r.featured ? "Unfeature" : "Feature"}</button>
                            <button name="op" value={r.status === "published" ? "unpublish" : "publish"} className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">{r.status === "published" ? "Unpublish" : "Publish"}</button>
                            {live && <Link prefetch={false} href={`${publicPath}/${r.slug}`} target="_blank" className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">View ↗</Link>}
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!rows.length && <p className="py-8 text-center text-sm text-muted">Nothing matches.</p>}
          </div>
        </Panel>
      </Bulk>
    </>
  );
}
