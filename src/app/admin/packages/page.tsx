import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { setPackageStatus } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { durationLabel, formatKes } from "@/lib/utils";

export default async function AdminPackages({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePerm("listings.moderate");
  const { q: raw } = await searchParams;
  const t = (raw ?? "").replace(/[%_,()*]/g, " ").trim().slice(0, 80);
  const supabase = await createClient();
  let query = supabase
    .from("packages")
    .select("id, slug, title, status, is_sample, price_from, currency, duration_days, duration_nights, company:companies(name, status)")
    .order("created_at", { ascending: false })
    .limit(300);
  if (t) query = query.ilike("title", `%${t}%`);
  const { data } = await query;
  return (
    <>
      <PageTitle title="Packages" text="Unpublish anything misleading. Companies can edit their own packages.">
        <form><input name="q" defaultValue={t} placeholder="Search packages" aria-label="Search packages" className="h-9 rounded-lg border border-line bg-white px-3 text-sm" /></form>
      </PageTitle>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="pb-3">Package</th><th className="pb-3">Company</th><th className="pb-3">Price</th><th className="pb-3">Status</th><th /></tr></thead>
            <tbody>
              {(data ?? []).map((p) => {
                const co = p.company as unknown as { name: string; status: string };
                return (
                  <tr key={p.id} className="border-t border-[#eceef1]">
                    <td className="py-3"><strong>{p.title}</strong> {p.is_sample && <Badge variant="sample">Sample</Badge>}<span className="block text-xs text-muted">{durationLabel(p.duration_days, p.duration_nights)}</span></td>
                    <td className="py-3">{co.name}{co.status !== "approved" && <span className="block text-xs text-muted">company {co.status}</span>}</td>
                    <td className="py-3">{formatKes(p.price_from, p.currency)}</td>
                    <td className="py-3"><Badge variant={p.status === "published" ? "default" : "muted"}>{p.status}</Badge></td>
                    <td className="py-3 text-right">
                      <form action={setPackageStatus} className="flex justify-end gap-1.5">
                        <input type="hidden" name="id" value={p.id} />
                        <button name="status" value={p.status === "published" ? "draft" : "published"} className="rounded-md border border-line px-2.5 py-1 text-xs font-bold hover:bg-[#f2f4f2]">{p.status === "published" ? "Unpublish" : "Publish"}</button>
                        {p.status === "published" && co.status === "approved" && <Link href={`/packages/${p.slug}`} target="_blank" className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">View ↗</Link>}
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
