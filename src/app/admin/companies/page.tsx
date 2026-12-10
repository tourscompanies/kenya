import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { moderateCompany } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";

export default async function AdminCompanies({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  let q = supabase
    .from("companies")
    .select("id, slug, name, email, phone, website, licence_number, licence_verified, featured, status, is_sample, created_at, category:categories(name), location:locations(name), packages(count)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (sp.status && ["pending", "approved", "rejected"].includes(sp.status)) q = q.eq("status", sp.status);
  if (sp.q) q = q.ilike("name", `%${sp.q.replace(/[%_]/g, "")}%`);
  const { data } = await q;
  const tabs = [["", "All"], ["pending", "Waiting for review"], ["approved", "Live"], ["rejected", "Rejected"]];
  return (
    <>
      <PageTitle title="Companies" text="Approve new profiles and mark licences you have checked with the Tourism Regulatory Authority." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tabs.map(([v, l]) => (
          <Link key={v} href={v ? `?status=${v}` : "?"} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", (sp.status ?? "") === v ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>
        ))}
        <form className="ml-auto">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <input name="q" defaultValue={sp.q} placeholder="Search by name" className="h-9 rounded-lg border border-line bg-white px-3 text-sm" />
        </form>
      </div>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted">
                <th className="pb-3">Company</th><th className="pb-3">Contact</th><th className="pb-3">Licence</th><th className="pb-3">Packages</th><th className="pb-3">Status</th><th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((c) => (
                <tr key={c.id} className="border-t border-[#eceef1] align-top">
                  <td className="py-3">
                    <strong>{c.name}</strong> {c.is_sample && <Badge variant="sample">Sample</Badge>} {c.featured && <Badge variant="solid">Featured</Badge>}
                    <span className="block text-xs text-muted">{(c.category as unknown as { name: string } | null)?.name ?? "—"} · {(c.location as unknown as { name: string } | null)?.name ?? "—"} · joined {formatDate(c.created_at.slice(0, 10))}</span>
                  </td>
                  <td className="py-3 text-xs">
                    {c.email ?? "—"}<br />{c.phone}
                    {c.website && <><br /><a href={c.website} target="_blank" rel="noopener nofollow" className="text-brand underline">website</a></>}
                  </td>
                  <td className="py-3 text-xs">
                    {c.licence_number ?? <span className="text-muted">Not given</span>}
                    {c.licence_verified && <span className="mt-1 flex items-center gap-1 font-bold text-brand"><BadgeCheck className="size-3.5" /> Checked</span>}
                  </td>
                  <td className="py-3">{(c.packages as unknown as { count: number }[])[0]?.count ?? 0}</td>
                  <td className="py-3"><Badge variant={c.status === "approved" ? "default" : c.status === "pending" ? "warning" : "sample"}>{c.status}</Badge></td>
                  <td className="py-3">
                    <form action={moderateCompany} className="flex flex-wrap justify-end gap-1.5">
                      <input type="hidden" name="id" value={c.id} />
                      {c.status !== "approved" && <Act op="approve" className="bg-brand text-white">Approve</Act>}
                      {c.status !== "rejected" && <Act op="reject">Reject</Act>}
                      {c.licence_number && <Act op="verify"><BadgeCheck className="size-3.5" /> {c.licence_verified ? "Unmark licence" : "Licence checked"}</Act>}
                      {c.status === "approved" && <Act op="feature"><Star className="size-3.5" /> {c.featured ? "Unfeature" : "Feature"}</Act>}
                      {c.status === "approved" && <Link href={`/companies/${c.slug}`} target="_blank" className="rounded-md border border-line px-2.5 py-1 text-xs font-bold">View ↗</Link>}
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.length && <p className="py-6 text-center text-sm text-muted">No companies match.</p>}
        </div>
      </Panel>
    </>
  );
}

function Act({ op, children, className }: { op: string; children: React.ReactNode; className?: string }) {
  return (
    <button name="op" value={op} className={cn("inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-bold hover:bg-[#f2f4f2]", className)}>
      {children}
    </button>
  );
}
