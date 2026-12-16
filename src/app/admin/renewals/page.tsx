import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { WaScriptButton } from "@/components/dashboard/wa-script-button";
import { sendRenewalReminders } from "@/app/actions/reports";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { emailConfigured } from "@/lib/email";
import { FOUNDING_PRICE, priceFor, type Period, type PlanId } from "@/lib/plans";
import { formatDate, formatKes, siteUrl, whatsappFor } from "@/lib/utils";

export const dynamic = "force-dynamic";

type M = { id: string; plan: string; period: string; amount: number; ends_at: string; founding: boolean; complimentary: boolean; company_id: string;
  company: { name: string; slug: string; phone: string | null; whatsapp: string | null; owner: { email: string | null } | null } | null };

export default async function Renewals({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requirePerm("finance.view");
  const sp = await searchParams;
  const supabase = await createClient();
  const now = Date.now();
  const { data } = await supabase.from("memberships")
    .select("id, plan, period, amount, ends_at, founding, complimentary, company_id, company:companies!memberships_company_id_fkey(name, slug, phone, whatsapp, owner:profiles!companies_owner_id_fkey(email))")
    .eq("status", "active").not("ends_at", "is", null).gte("ends_at", new Date(now - 30 * 86400000).toISOString()).lte("ends_at", new Date(now + 45 * 86400000).toISOString())
    .order("ends_at");
  const rows = (data ?? []) as unknown as M[];
  const ids = rows.map((r) => r.id);
  const { data: logs } = ids.length ? await supabase.from("outreach_log").select("period_key, kind, channel").in("period_key", ids) : { data: [] };
  const sent = new Set((logs ?? []).map((l) => `${l.period_key}:${l.kind}:${l.channel}`));
  return (
    <>
      <PageTitle title="Plan renewals" text="Plans ending in the next 45 days (and any that ended in the last 30). Remind each business 14 days and 3 days before the end date." />
      {sp.msg && <p className="mb-4 rounded-lg bg-brand-mint p-3 text-sm font-semibold text-brand" role="status">{sp.msg}</p>}
      <Panel className="mb-4">
        <form action={sendRenewalReminders} className="flex flex-wrap items-center gap-3">
          <p className="flex-1 text-sm">Sends the email reminder to every plan ending within 14 days that hasn’t had one yet (the 3-day reminder goes in the last 3 days). Press it daily, or when you open this page.{!emailConfigured() && <span className="block text-accent">Email isn’t set up on the server (RESEND_API_KEY): use the WhatsApp buttons.</span>}</p>
          <button disabled={!emailConfigured()} className="h-10 rounded-lg bg-brand px-4 text-sm font-bold text-white disabled:opacity-50">Send due reminder emails</button>
        </form>
      </Panel>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8592a3]"><th className="pb-3">Business</th><th className="pb-3">Plan</th><th className="pb-3">Ends</th><th className="pb-3">Renewal price</th><th className="pb-3">Remind</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const days = Math.ceil((new Date(r.ends_at).getTime() - now) / 86400000);
                const kind = days <= 3 ? "renewal_3" : "renewal_14";
                const price = r.founding ? FOUNDING_PRICE : r.plan === "lifetime" ? 0 : priceFor(r.plan as PlanId, r.period as Period);
                const plan = r.plan.replace(/^./, (x) => x.toUpperCase());
                const link = r.founding ? `${siteUrl()}/pricing/checkout?plan=gold&period=yearly&founding=1` : `${siteUrl()}/pricing#plans`;
                const message = `Hello ${r.company?.name}, your ${plan} plan on Tour Companies in Kenya ${days >= 0 ? `ends on ${formatDate(r.ends_at.slice(0, 10))}` : `ended on ${formatDate(r.ends_at.slice(0, 10))}`}. Renew to keep your badge, featured placement and ranking${r.founding ? " at your Founding price of KSh 18,000 a year" : ""}. Pay by M-Pesa or card here:\n${link}`;
                return (
                  <tr key={r.id} className="border-t border-[#eceef1]">
                    <td className="py-2.5">{r.company ? <Link prefetch={false} href={`/companies/${r.company.slug}`} target="_blank" className="font-bold hover:text-brand">{r.company.name}</Link> : "—"}<span className="block text-xs text-muted">{r.company?.owner?.email ?? "no owner email"}</span></td>
                    <td className="py-2.5">{plan}{r.founding && <span className="ml-1 text-xs font-bold text-accent-dark">Founding</span>}{r.complimentary && <span className="ml-1 text-xs font-bold text-[#7a4ad8]">Complimentary</span>}</td>
                    <td className={days < 0 ? "py-2.5 font-bold text-accent" : days <= 14 ? "py-2.5 font-bold" : "py-2.5"}>{formatDate(r.ends_at.slice(0, 10))}<span className="block text-xs font-normal text-muted">{days >= 0 ? `in ${days} days` : `${-days} days ago`}</span></td>
                    <td className="py-2.5">{price ? formatKes(price) : "—"}</td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <WaScriptButton number={whatsappFor(r.company?.whatsapp, r.company?.phone)} companyId={r.company_id} kind={kind} periodKey={r.id} label="WhatsApp" sent={sent.has(`${r.id}:${kind}:whatsapp`)} message={message} />
                        {(sent.has(`${r.id}:renewal_14:email`) || sent.has(`${r.id}:renewal_3:email`)) && <span className="text-xs font-semibold text-brand">Emailed ✓</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <p className="py-8 text-center text-sm text-muted">No plans end in the next 45 days.</p>}
        </div>
      </Panel>
    </>
  );
}
