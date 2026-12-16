import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { WaScriptButton } from "@/components/dashboard/wa-script-button";
import { sendLeadsReports } from "@/app/actions/reports";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { emailConfigured } from "@/lib/email";
import { countyMemberAverages, lastMonthStart, monthLabel, reportData, reportWhatsApp, type ReportRow } from "@/lib/leads-report";
import { cn, whatsappFor } from "@/lib/utils";

export const dynamic = "force-dynamic";
const PER_PAGE = 60;

export default async function LeadsReports({ searchParams }: { searchParams: Promise<{ month?: string; msg?: string; page?: string; show?: string }> }) {
  await requirePerm("companies.manage");
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "") ? `${sp.month}-01` : /^\d{4}-\d{2}-01$/.test(sp.month ?? "") ? sp.month! : lastMonthStart();
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  const [{ data }, { data: logs }] = await Promise.all([
    supabase.rpc("monthly_leads_report", { month_start: month }),
    supabase.from("outreach_log").select("company_id, channel").eq("kind", "leads_report").eq("period_key", month).limit(5000),
  ]);
  const all = (data ?? []) as ReportRow[];
  const avg = countyMemberAverages(all);
  const sentEmail = new Set((logs ?? []).filter((l) => l.channel === "email").map((l) => l.company_id as string));
  const sentWa = new Set((logs ?? []).filter((l) => l.channel === "whatsapp").map((l) => l.company_id as string));
  const rows = sp.show === "active" ? all.filter((r) => Number(r.views) > 0) : all;
  const slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const unclaimed = slice.filter((r) => !r.owner_email).map((r) => r.company_id);
  const { data: tokens } = unclaimed.length ? await supabase.rpc("claim_link_tokens", { ids: unclaimed }) : { data: [] };
  const tokenOf = new Map(((tokens ?? []) as { company_id: string; token: string }[]).map((t) => [t.company_id, t.token]));
  const emailable = all.filter((r) => !r.no_reports && (r.owner_email || r.email));
  const totals = all.reduce((t, r) => ({ views: t.views + Number(r.views), wa: t.wa + Number(r.whatsapp_clicks), ph: t.ph + Number(r.phone_clicks), enq: t.enq + Number(r.enquiries) }), { views: 0, wa: 0, ph: 0, enq: 0 });
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(`${lastMonthStart()}T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() - i + 1); return d.toISOString().slice(0, 10); });
  const pages = Math.ceil(rows.length / PER_PAGE);

  return (
    <>
      <PageTitle title="Monthly leads reports" text="What travellers did on each listing last month. Send the report to every company on the 1st: by email in batches, or one by one on WhatsApp." />
      {sp.msg && <p className="mb-4 rounded-lg bg-brand-mint p-3 text-sm font-semibold text-brand" role="status">{sp.msg}</p>}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {months.map((m) => <Link prefetch={false} key={m} href={`?month=${m.slice(0, 7)}`} className={cn("rounded-lg px-3 py-1.5 text-sm font-bold", m === month ? "bg-brand text-white" : "bg-white text-muted")}>{monthLabel(m)}</Link>)}
        <Link prefetch={false} href={`?month=${month.slice(0, 7)}${sp.show === "active" ? "" : "&show=active"}`} className="ml-auto text-sm font-bold text-brand hover:underline">{sp.show === "active" ? "Show all companies" : "Only companies with views"}</Link>
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        {[["Views", totals.views], ["WhatsApp clicks", totals.wa], ["Phone clicks", totals.ph], ["Enquiries", totals.enq]].map(([l, n]) => (
          <div key={String(l)} className="rounded-xl bg-white p-4 shadow-[0_2px_6px_#22303e0d]"><p className="text-xs font-bold uppercase text-muted">{l}</p><p className="text-2xl font-extrabold">{Number(n).toLocaleString("en-KE")}</p></div>
        ))}
      </div>
      <Panel className="mb-4">
        <form action={sendLeadsReports} className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="month" value={month} />
          <p className="flex-1 text-sm"><strong>{sentEmail.size}</strong> of {emailable.length} report emails sent for {monthLabel(month)}. Each press sends up to 80, to stay within the daily email limit.{!emailConfigured() && <span className="block text-accent">Email isn’t set up on the server (RESEND_API_KEY), so use WhatsApp for now.</span>}</p>
          <button disabled={!emailConfigured() || sentEmail.size >= emailable.length} className="h-10 rounded-lg bg-brand px-4 text-sm font-bold text-white disabled:opacity-50">Email the next 80 reports</button>
        </form>
      </Panel>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8592a3]"><th className="pb-3">Company</th><th className="pb-3 text-right">Views</th><th className="pb-3 text-right">WhatsApp</th><th className="pb-3 text-right">Phone</th><th className="pb-3 text-right">Enquiries</th><th className="pb-3 pl-4">Send</th></tr></thead>
            <tbody>
              {slice.map((r) => {
                const d = reportData(r, month, tokenOf.get(r.company_id) ?? null, avg);
                return (
                  <tr key={r.company_id} className="border-t border-[#eceef1]">
                    <td className="py-2.5"><Link prefetch={false} href={`/companies/${r.slug}`} target="_blank" className="font-bold hover:text-brand">{r.name}</Link><span className="block text-xs text-muted">{[r.county, r.owner_email ? "claimed" : "unclaimed", r.plan_level >= 2 ? "Gold+" : r.plan_level === 1 ? "Standard" : null, r.no_reports ? "opted out" : null].filter(Boolean).join(" · ")}</span></td>
                    <td className="py-2.5 text-right font-bold tabular-nums">{r.views}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.whatsapp_clicks}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.phone_clicks}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.enquiries}</td>
                    <td className="py-2.5 pl-4">
                      <div className="flex items-center gap-2">
                        {!r.no_reports && <WaScriptButton number={whatsappFor(r.whatsapp, r.phone)} companyId={r.company_id} kind="leads_report" periodKey={month} label="Report" sent={sentWa.has(r.company_id)} message={reportWhatsApp(d)} />}
                        {sentEmail.has(r.company_id) && <span className="text-xs font-semibold text-brand">Emailed ✓</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!slice.length && <p className="py-8 text-center text-sm text-muted">No data for this month yet.</p>}
        </div>
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            {page > 1 ? <Link prefetch={false} href={`?month=${month.slice(0, 7)}${sp.show ? `&show=${sp.show}` : ""}&page=${page - 1}`} className="font-bold text-brand">← Previous</Link> : <span />}
            <span className="text-muted">Page {page} of {pages}</span>
            {page < pages ? <Link prefetch={false} href={`?month=${month.slice(0, 7)}${sp.show ? `&show=${sp.show}` : ""}&page=${page + 1}`} className="font-bold text-brand">Next →</Link> : <span />}
          </div>
        )}
      </Panel>
    </>
  );
}
