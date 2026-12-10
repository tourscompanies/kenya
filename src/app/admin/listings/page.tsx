import { requirePerm } from "@/lib/viewer";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { toggleFeatured } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { cn, formatKes } from "@/lib/utils";

const tabs = { packages: ["Packages", "/packages", "price_from", "title"], hotels: ["Hotels", "/hotels", "price_from", "name"], vehicles: ["Car hire", "/car-hire", "daily_rate", "name"] } as const;

export default async function AdminListings({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  await requirePerm("listings.feature");
  const { t = "packages" } = await searchParams;
  const table = (t in tabs ? t : "packages") as keyof typeof tabs;
  const [, publicPath, priceCol, nameCol] = tabs[table];
  const supabase = await createClient();
  const { data } = await supabase.from(table).select(`id, slug, ${nameCol}, status, featured, is_sample, ${priceCol}, currency, company:companies(name, status)`).order("featured", { ascending: false }).order("created_at", { ascending: false }).limit(300);
  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  return (
    <>
      <PageTitle title="Featured listings" text="Featured items appear first and in the homepage “Top local experiences” tabs." />
      <div className="mb-4 flex gap-2">
        {Object.entries(tabs).map(([k, [l]]) => (
          <Link key={k} href={`?t=${k}`} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", table === k ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>
        ))}
      </div>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="pb-3">Listing</th><th className="pb-3">Company</th><th className="pb-3">Price</th><th className="pb-3">Status</th><th className="pb-3 text-right">Actions</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const co = r.company as { name: string; status: string } | null;
                return (
                  <tr key={r.id as string} className="border-t border-[#eceef1]">
                    <td className="py-3"><strong>{r[nameCol] as string}</strong> {(r.is_sample as boolean) && <Badge variant="sample">Sample</Badge>} {(r.featured as boolean) && <Badge variant="solid">Featured</Badge>}</td>
                    <td className="py-3">{co?.name}{co?.status !== "approved" && <span className="block text-xs text-muted">company {co?.status}</span>}</td>
                    <td className="py-3">{formatKes(r[priceCol] as number | null, r.currency as string)}</td>
                    <td className="py-3"><Badge variant={r.status === "published" ? "default" : "muted"}>{r.status as string}</Badge></td>
                    <td className="py-3">
                      <form action={toggleFeatured} className="flex justify-end gap-1.5">
                        <input type="hidden" name="table" value={table} />
                        <input type="hidden" name="id" value={r.id as string} />
                        <button name="op" value="feature" className={cn("rounded-md px-2.5 py-1 text-xs font-bold", r.featured ? "bg-[#1f3a2c] text-white" : "border border-line")}>{r.featured ? "Unfeature" : "Feature"}</button>
                        <button name="op" value={r.status === "published" ? "unpublish" : "publish"} className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">{r.status === "published" ? "Unpublish" : "Publish"}</button>
                        {r.status === "published" && co?.status === "approved" && <Link href={`${publicPath}/${r.slug}`} target="_blank" className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">View ↗</Link>}
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
