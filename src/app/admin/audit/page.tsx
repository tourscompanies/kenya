import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Pagination } from "@/components/dashboard/pagination";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";

const PER = 50;
type Row = { id: number; action: string; entity: string; entity_id: string | null; details: Record<string, unknown>; created_at: string; actor: { full_name: string | null; email: string | null } | null };

export default async function AuditLog({ searchParams }: { searchParams: Promise<{ entity?: string; action?: string; page?: string }> }) {
  await requirePerm("audit.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  let q = supabase.from("audit_logs").select("id, action, entity, entity_id, details, created_at, actor:profiles!audit_logs_actor_id_fkey(full_name, email)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (sp.entity) q = q.eq("entity", sp.entity);
  if (sp.action) q = q.ilike("action", `${sp.action.replace(/[%_]/g, "")}%`);
  const { data, count } = await q;
  const entities = ["companies", "packages", "rank_claims", "reviews", "experts", "partners", "counties", "profiles", "admin_role_permissions", "newsletter_subscribers"];
  return (
    <>
      <PageTitle title="Activity logs" text="Every approval, rejection, role change, export and setting change made by staff. Entries can’t be edited or deleted." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link prefetch={false} href="/admin/audit" className={`rounded-lg px-3 py-1.5 text-sm font-bold ${!sp.entity ? "bg-brand text-white" : "bg-white text-muted"}`}>All</Link>
        {entities.map((e) => <Link prefetch={false} key={e} href={`?entity=${e}`} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${sp.entity === e ? "bg-brand text-white" : "bg-white text-muted"}`}>{e.replace(/_/g, " ")}</Link>)}
      </div>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8592a3]"><th className="pb-3">When</th><th className="pb-3">Staff member</th><th className="pb-3">Action</th><th className="pb-3">Record</th><th className="pb-3">Details</th></tr></thead>
            <tbody>
              {((data ?? []) as unknown as Row[]).map((a) => (
                <tr key={a.id} className="border-t border-[#eceef1] align-top">
                  <td className="whitespace-nowrap py-2.5 text-xs">{new Date(a.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}</td>
                  <td className="py-2.5">{a.actor?.full_name || a.actor?.email || "—"}</td>
                  <td className="py-2.5 font-semibold">{a.action.replace(/[._]/g, " ")}</td>
                  <td className="py-2.5 text-xs text-muted">{a.entity}{a.entity_id ? ` · ${a.entity_id.slice(0, 8)}` : ""}</td>
                  <td className="max-w-xs truncate py-2.5 font-mono text-xs text-muted" title={JSON.stringify(a.details)}>{Object.keys(a.details ?? {}).length ? JSON.stringify(a.details) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.length && <p className="py-8 text-center text-sm text-muted">No activity recorded yet.</p>}
        </div>
      </Panel>
      <Pagination total={count ?? 0} page={page} perPage={PER} basePath="/admin/audit" params={{ entity: sp.entity, action: sp.action }} />
    </>
  );
}
