import { PageTitle, Panel, StatCard } from "@/components/dashboard/shell";
import { Pagination } from "@/components/dashboard/pagination";
import { Badge } from "@/components/ui/badge";
import { setNewsletterStatus } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { formatDate } from "@/lib/utils";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";

const PER = 50;

export default async function Newsletter({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requirePerm("marketing.manage");
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const supabase = await createClient();
  const [{ data, count }, active] = await Promise.all([
    supabase.from("newsletter_subscribers").select("id, email, consent, status, source, created_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1),
    supabase.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "subscribed"),
  ]);
  return (
    <>
      <PageTitle title="Newsletter" text="People who signed up in the site footer and ticked the consent box. Sending campaigns comes later, once email sending is set up." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Subscribed" value={String(active.count ?? 0)} />
        <StatCard label="All sign-ups" value={String(count ?? 0)} tone="blue" />
      </div>
      <Bulk table="newsletter_subscribers" ops={[
        { op: "set:status:subscribed", label: "Resubscribe" },
        { op: "set:status:unsubscribed", label: "Unsubscribe" },
        { op: "delete", label: "Delete", tone: "danger", confirm: "Permanently delete {n} sign-ups?" },
      ]}>
      <Panel>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#8592a3]"><th className="w-8 pb-3"><SelectAll /></th><th className="pb-3">Email</th><th className="pb-3">Source</th><th className="pb-3">Signed up</th><th className="pb-3">Status</th><th /></tr></thead>
          <tbody>
            {data?.map((s) => (
              <tr key={s.id} className="border-t border-[#eceef1]">
                <td className="py-2.5"><RowCheck id={s.id} label={s.email} /></td>
                <td className="py-2.5">{s.email}</td><td className="py-2.5 text-xs text-muted">{s.source ?? "—"}</td>
                <td className="py-2.5 text-xs">{formatDate(s.created_at.slice(0, 10))}</td>
                <td className="py-2.5"><Badge variant={s.status === "subscribed" ? "default" : "muted"}>{s.status}</Badge></td>
                <td className="py-2.5 text-right">
                  <form action={setNewsletterStatus}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="status" value={s.status === "subscribed" ? "unsubscribed" : "subscribed"} />
                    <button className="rounded-md border border-line px-2.5 py-1 text-xs font-bold hover:border-brand">{s.status === "subscribed" ? "Unsubscribe" : "Resubscribe"}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data?.length && <p className="py-8 text-center text-sm text-muted">No sign-ups yet. The footer form adds people here.</p>}
      </Panel>
      </Bulk>
      <Pagination total={count ?? 0} page={page} perPage={PER} basePath="/admin/newsletter" params={{}} />
    </>
  );
}
