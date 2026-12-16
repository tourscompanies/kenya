import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { WaScriptButton } from "@/components/dashboard/wa-script-button";
import { saveLead } from "@/app/actions/sales";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { salesScript } from "@/lib/sales-scripts";
import { cn, formatDate, whatsappFor } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUSES = [
  ["new", "Not contacted"], ["messaged", "Messaged"], ["replied", "Replied"], ["claimed", "Claimed"],
  ["trial", "Trying it"], ["paid", "Paid"], ["declined", "Said no"],
] as const;
const PER_PAGE = 50;

type Co = { id: string; name: string; slug: string; phone: string | null; whatsapp: string | null; email: string | null; owner_id: string | null; location: { name: string; county: { name: string; slug: string } | null } | null };
type Lead = { company_id: string; status: string; next_follow_up: string | null; notes: string | null; no_reports: boolean; last_contact_at: string | null };

export default async function SalesPipeline({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; due?: string; page?: string }> }) {
  const v = await requirePerm("companies.manage");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const today = new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
  const supabase = await createClient();

  // Pipeline counts, and the company ids for a status or "follow-up due" filter.
  const { data: allLeads } = await supabase.from("sales_leads").select("company_id, status, next_follow_up").limit(5000);
  const leadsAll = (allLeads ?? []) as Pick<Lead, "company_id" | "status" | "next_follow_up">[];
  const { count: totalCos } = await supabase.from("companies").select("id", { count: "exact", head: true }).eq("status", "approved").eq("is_sample", false);
  const counts = new Map<string, number>();
  for (const l of leadsAll) counts.set(l.status, (counts.get(l.status) ?? 0) + 1);
  counts.set("new", (totalCos ?? 0) - leadsAll.filter((l) => l.status !== "new").length);
  const due = leadsAll.filter((l) => l.next_follow_up && l.next_follow_up <= today && !["paid", "declined"].includes(l.status)).length;

  // Filter on a light list of every company, then load full details for one page of 50 (keeps request URLs short).
  const { data: allCos } = await supabase.from("companies").select("id, name").eq("status", "approved").eq("is_sample", false).order("name").limit(5000);
  const statusOf = new Map(leadsAll.map((l) => [l.company_id, l]));
  const needle = (sp.q ?? "").trim().toLowerCase();
  const matching = ((allCos ?? []) as { id: string; name: string }[]).filter((c) => {
    const l = statusOf.get(c.id);
    if (needle && !c.name.toLowerCase().includes(needle)) return false;
    if (sp.due) return !!l?.next_follow_up && l.next_follow_up <= today && !["paid", "declined"].includes(l.status);
    if (sp.status) return (l?.status ?? "new") === sp.status;
    return true;
  });
  const count = matching.length;
  const pageIds = matching.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((c) => c.id);
  const { data: cos } = pageIds.length
    ? await supabase.from("companies").select("id, name, slug, phone, whatsapp, email, owner_id, location:locations(name, county:counties(name, slug))").in("id", pageIds).order("name")
    : { data: [] };
  const filtered = (cos ?? []) as unknown as Co[];
  const ids = filtered.map((c) => c.id);
  const [{ data: leadRows }, { data: tokens }, { data: sent }, { data: left }] = await Promise.all([
    ids.length ? supabase.from("sales_leads").select("company_id, status, next_follow_up, notes, no_reports, last_contact_at").in("company_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? supabase.rpc("claim_link_tokens", { ids }) : Promise.resolve({ data: [] }),
    ids.length ? supabase.from("outreach_log").select("company_id, kind").in("company_id", ids).in("kind", ["claim_message", "offer_message"]) : Promise.resolve({ data: [] }),
    supabase.rpc("founding_places_left"),
  ]);
  const leads = new Map(((leadRows ?? []) as Lead[]).map((l) => [l.company_id, l]));
  const tokenOf = new Map(((tokens ?? []) as { company_id: string; token: string }[]).map((t) => [t.company_id, t.token]));
  const sentKinds = new Set(((sent ?? []) as { company_id: string; kind: string }[]).map((s) => `${s.company_id}:${s.kind}`));
  const pages = Math.ceil((count ?? 0) / PER_PAGE);
  const href = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries({ ...sp, page: undefined, ...over })) if (val) p.set(k, val);
    return `/admin/sales${p.size ? `?${p}` : ""}`;
  };
  const sender = v.fullName?.split(" ")[0] ?? "";

  return (
    <>
      <PageTitle title="Sales pipeline" text="Every listed company, where it stands, and the next WhatsApp message to send. Send messages one at a time; each one is logged here." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link prefetch={false} href={href({ status: undefined, due: undefined })} className={cn("rounded-lg px-3 py-1.5 text-sm font-bold", !sp.status && !sp.due ? "bg-brand text-white" : "bg-white text-muted")}>All · {totalCos ?? 0}</Link>
        <Link prefetch={false} href={href({ due: "1", status: undefined })} className={cn("rounded-lg px-3 py-1.5 text-sm font-bold", sp.due ? "bg-accent text-white" : "bg-white text-accent")}>Follow-up due · {due}</Link>
        {STATUSES.map(([s, label]) => <Link prefetch={false} key={s} href={href({ status: s, due: undefined })} className={cn("rounded-lg px-3 py-1.5 text-sm font-bold", sp.status === s ? "bg-brand text-white" : "bg-white text-muted")}>{label} · {Math.max(0, counts.get(s) ?? 0)}</Link>)}
      </div>
      <form className="mb-4 flex flex-wrap gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q} placeholder="Search company name" className="h-10 w-64 rounded-lg border border-line bg-white px-3 text-sm" />
        <button className="h-10 rounded-lg bg-brand px-4 text-sm font-bold text-white">Search</button>
        <p className="ml-auto self-center text-xs text-muted">Founding places left: <strong className="text-ink">{Number(left ?? 0)}</strong> · Aim: 30 new messages a day</p>
      </form>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8592a3]"><th className="pb-3">Company</th><th className="pb-3">Send on WhatsApp</th><th className="pb-3">Status · follow-up · notes</th></tr></thead>
            <tbody>
              {filtered.map((c) => {
                const l = leads.get(c.id);
                const wa = whatsappFor(c.whatsapp, c.phone);
                const lead = { name: c.name, slug: c.slug, county: c.location?.county?.name ?? null, token: tokenOf.get(c.id) ?? null, placesLeft: Number(left ?? 0) };
                const overdue = l?.next_follow_up && l.next_follow_up <= today && !["paid", "declined"].includes(l.status);
                return (
                  <tr key={c.id} className="border-t border-[#eceef1] align-top">
                    <td className="py-3 pr-3">
                      <Link prefetch={false} href={`/companies/${c.slug}`} target="_blank" className="font-bold hover:text-brand">{c.name}</Link>
                      <span className="block text-xs text-muted">{[c.location?.county?.name, c.phone].filter(Boolean).join(" · ")}</span>
                      <span className={cn("mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold", c.owner_id ? "bg-brand-mint text-brand" : "bg-paper text-muted")}>{c.owner_id ? "Claimed" : "Unclaimed"}</span>
                      {l?.last_contact_at && <span className="ml-1 text-xs text-muted">last contact {formatDate(l.last_contact_at.slice(0, 10))}</span>}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap gap-1.5">
                        {!c.owner_id && <WaScriptButton number={wa} companyId={c.id} kind="claim_message" periodKey={today} label="Claim message" sent={sentKinds.has(`${c.id}:claim_message`)} message={salesScript("claim", lead, sender)} />}
                        {!c.owner_id && l && l.status !== "new" && <WaScriptButton number={wa} companyId={c.id} kind="claim_message" periodKey={`f-${today}`} label="Follow-up" message={salesScript("follow_up", lead, sender)} className="bg-white text-[#0b7b6c] ring-1 ring-[#25d366]/40 hover:bg-[#effbf3]" />}
                        {(c.owner_id || l?.status === "replied") && l?.status !== "paid" && <WaScriptButton number={wa} companyId={c.id} kind="offer_message" periodKey={today} label="Founding offer" sent={sentKinds.has(`${c.id}:offer_message`)} message={salesScript("offer", lead, sender)} />}
                      </div>
                    </td>
                    <td className="py-3">
                      <form action={saveLead} className="flex flex-wrap items-start gap-1.5">
                        <input type="hidden" name="companyId" value={c.id} />
                        <select name="status" defaultValue={l?.status ?? "new"} className="h-8 rounded-md border border-line bg-white px-2 text-xs font-semibold">{STATUSES.map(([s, label]) => <option key={s} value={s}>{label}</option>)}</select>
                        <input type="date" name="nextFollowUp" defaultValue={l?.next_follow_up ?? ""} aria-label="Next follow-up" className={cn("h-8 rounded-md border px-2 text-xs", overdue ? "border-accent text-accent" : "border-line")} />
                        <input name="notes" defaultValue={l?.notes ?? ""} placeholder="Notes" className="h-8 w-56 rounded-md border border-line px-2 text-xs" />
                        <label className="flex h-8 items-center gap-1 text-xs text-muted"><input type="checkbox" name="noReports" defaultChecked={l?.no_reports} className="accent-[#0d9482]" /> No reports</label>
                        <button className="h-8 rounded-md bg-brand px-3 text-xs font-bold text-white">Save</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!filtered.length && <p className="py-8 text-center text-sm text-muted">No companies match.</p>}
        </div>
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm">
            {page > 1 ? <Link prefetch={false} href={href({ page: String(page - 1) })} className="font-bold text-brand">← Previous</Link> : <span />}
            <span className="text-muted">Page {page} of {pages}</span>
            {page < pages ? <Link prefetch={false} href={href({ page: String(page + 1) })} className="font-bold text-brand">Next →</Link> : <span />}
          </div>
        )}
      </Panel>
    </>
  );
}
