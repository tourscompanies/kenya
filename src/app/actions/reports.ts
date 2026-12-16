"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { emailConfigured, sendLeadsReport, sendRenewalReminder } from "@/lib/email";
import { countyMemberAverages, reportData, type ReportRow } from "@/lib/leads-report";
import { formatDate, siteUrl } from "@/lib/utils";

/** How many emails one click sends: keeps within the email provider's daily limit. Press again for the next batch. */
const BATCH = 80;

/** Emails this month's leads report to the next batch of companies that haven't had it (and haven't opted out). */
export async function sendLeadsReports(fd: FormData) {
  const v = await requirePerm("companies.manage");
  const month = String(fd.get("month") ?? "");
  if (!/^\d{4}-\d{2}-01$/.test(month)) redirect("/admin/reports?msg=Choose%20a%20month");
  if (!emailConfigured()) redirect(`/admin/reports?month=${month}&msg=${encodeURIComponent("Email isn’t set up (RESEND_API_KEY), so nothing was sent.")}`);
  const supabase = await createClient();
  const [{ data }, { data: done }] = await Promise.all([
    supabase.rpc("monthly_leads_report", { month_start: month }),
    supabase.from("outreach_log").select("company_id").eq("kind", "leads_report").eq("period_key", month).eq("channel", "email").limit(5000),
  ]);
  const rows = (data ?? []) as ReportRow[];
  const sent = new Set((done ?? []).map((d) => d.company_id as string));
  const todo = rows.filter((r) => !r.no_reports && !sent.has(r.company_id) && (r.owner_email || r.email)).slice(0, BATCH);
  const unclaimed = todo.filter((r) => !r.owner_email).map((r) => r.company_id);
  const { data: tokens } = unclaimed.length ? await supabase.rpc("claim_link_tokens", { ids: unclaimed }) : { data: [] };
  const tokenOf = new Map(((tokens ?? []) as { company_id: string; token: string }[]).map((t) => [t.company_id, t.token]));
  const avg = countyMemberAverages(rows);
  let ok = 0;
  for (const r of todo) {
    const d = reportData(r, month, tokenOf.get(r.company_id) ?? null, avg);
    if (await sendLeadsReport((r.owner_email || r.email)!, d, `${r.company_id}/${month}`)) {
      ok++;
      await supabase.from("outreach_log").insert({ company_id: r.company_id, kind: "leads_report", period_key: month, channel: "email", sent_by: v.id });
    }
  }
  const remaining = rows.filter((r) => !r.no_reports && !sent.has(r.company_id) && (r.owner_email || r.email)).length - ok;
  redirect(`/admin/reports?month=${month}&msg=${encodeURIComponent(`Sent ${ok} report emails.${remaining > 0 ? ` ${remaining} still to send: press the button again (tomorrow if you hit the daily email limit).` : " All done for this month."}`)}`);
}

/** Emails plan-renewal reminders: 14 days and 3 days before a plan ends. */
export async function sendRenewalReminders() {
  const v = await requirePerm("finance.view");
  const supabase = await createClient();
  const now = Date.now();
  const { data } = await supabase.from("memberships")
    .select("id, plan, ends_at, founding, complimentary, company_id, company:companies!memberships_company_id_fkey(name, owner:profiles!companies_owner_id_fkey(email, full_name))")
    .eq("status", "active").gte("ends_at", new Date(now).toISOString()).lte("ends_at", new Date(now + 14 * 86400000).toISOString());
  type M = { id: string; plan: string; ends_at: string; founding: boolean; company_id: string; company: { name: string; owner: { email: string | null; full_name: string | null } | null } | null };
  let ok = 0;
  for (const m of (data ?? []) as unknown as M[]) {
    const days = Math.ceil((new Date(m.ends_at).getTime() - now) / 86400000);
    const kind = days <= 3 ? "renewal_3" : "renewal_14";
    const { data: already } = await supabase.from("outreach_log").select("id").eq("company_id", m.company_id).eq("kind", kind).eq("period_key", m.id).eq("channel", "email").maybeSingle();
    if (already || !m.company) continue;
    const plan = m.plan.replace(/^./, (x) => x.toUpperCase());
    const payUrl = m.founding ? `${siteUrl()}/pricing/checkout?plan=gold&period=yearly&founding=1` : `${siteUrl()}/pricing#plans`;
    if (await sendRenewalReminder(m.company.owner, { key: `${m.id}/${kind}`, companyName: m.company.name, plan, endsOn: formatDate(m.ends_at.slice(0, 10)), days, payUrl, founding: m.founding })) {
      ok++;
      await supabase.from("outreach_log").insert({ company_id: m.company_id, kind, period_key: m.id, channel: "email", sent_by: v.id });
    }
  }
  redirect(`/admin/renewals?msg=${encodeURIComponent(ok ? `Sent ${ok} renewal reminder emails.` : "No reminder emails were due (or email isn’t set up).")}`);
}
