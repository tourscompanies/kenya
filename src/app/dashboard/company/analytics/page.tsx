import Link from "next/link";
import { PageTitle, Panel, StatCard } from "@/components/dashboard/shell";
import { RangeFilter } from "@/components/dashboard/range-filter";
import { Donut, TrendChart } from "@/components/dashboard/charts";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { dayList, resolveRange } from "@/lib/date-range";

type SP = Promise<{ range?: string; from?: string; to?: string }>;

export default async function CompanyAnalytics({ searchParams }: { searchParams: SP }) {
  const v = (await getViewer())!;
  const sp = await searchParams;
  const r = resolveRange(sp.range, sp.from, sp.to);
  const company = v.previewCompany ?? v.company;
  if (!company)
    return (
      <>
        <PageTitle title="Business analytics" />
        <Panel><p className="py-6 text-center text-sm text-muted">Create your <Link prefetch={false} href="/dashboard/company/profile" className="font-bold text-brand">company profile</Link> first. Numbers start once it is approved and live.</p></Panel>
      </>
    );
  const supabase = await createClient();
  const [stats, listings, enq] = await Promise.all([
    supabase.rpc("company_stats", { cid: company.id, from_day: r.fromDay, to_day: r.toDay }),
    supabase.rpc("company_listing_stats", { cid: company.id, from_day: r.fromDay, to_day: r.toDay }),
    supabase.from("enquiries").select("created_at, kind").eq("company_id", company.id).gte("created_at", r.fromTs).lte("created_at", r.toTs),
  ]);
  const ev = (stats.data ?? []) as { day: string; event: string; n: number }[];
  const sum = (pred: (e: string) => boolean) => ev.filter((x) => pred(x.event)).reduce((s, x) => s + Number(x.n), 0);
  const views = sum((e) => e.endsWith("_view"));
  const clicks = sum((e) => e.endsWith("_click"));
  const enquiries = enq.data?.length ?? 0;
  const days = dayList(r.fromDay, r.toDay);
  const series = days.map((d) => ({
    day: d,
    views: ev.filter((x) => x.day === d && x.event.endsWith("_view")).reduce((s, x) => s + Number(x.n), 0),
    clicks: ev.filter((x) => x.day === d && x.event.endsWith("_click")).reduce((s, x) => s + Number(x.n), 0),
    enquiries: (enq.data ?? []).filter((e) => new Date(new Date(e.created_at).getTime() + 3 * 3_600_000).toISOString().slice(0, 10) === d).length,
  }));
  const contact = [
    { name: "WhatsApp", n: sum((e) => e === "whatsapp_click") },
    { name: "Phone", n: sum((e) => e === "phone_click") },
    { name: "Website", n: sum((e) => e === "website_click") },
    { name: "Email", n: sum((e) => e === "email_click") },
  ].filter((x) => x.n > 0);
  const rows = (listings.data ?? []) as { kind: string; id: string; title: string; views: number; clicks: number }[];
  const rate = views ? `${(((clicks + enquiries) / views) * 100).toFixed(1)}%` : "—";
  return (
    <>
      <PageTitle title="Business analytics" text="How travellers find and contact you on Tour Companies in Kenya. Counts are one per visitor per listing per day.">
        <RangeFilter range={r.range} from={r.fromDay} to={r.toDay} />
      </PageTitle>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Profile & listing views" value={views} hint={`${sum((e) => e === "company_view")} on your profile`} />
        <StatCard label="Contact clicks" value={clicks} tone="accent" hint="WhatsApp, phone, website and email" />
        <StatCard label="Enquiries" value={enquiries} tone="blue" hint={`${(enq.data ?? []).filter((e) => e.kind === "booking").length} booking requests`} href="/dashboard/company/enquiries" />
        <StatCard label="Lead rate" value={rate} tone="amber" hint="Clicks and enquiries per view" />
      </div>
      <div className="mb-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Daily activity">
          <TrendChart data={series} series={[{ key: "views", label: "Views" }, { key: "clicks", label: "Contact clicks" }, { key: "enquiries", label: "Enquiries" }]} />
        </Panel>
        <Panel title="How people contact you">
          {contact.length ? <Donut data={contact} /> : <p className="py-10 text-center text-sm text-muted">No contact clicks in this period yet.</p>}
        </Panel>
      </div>
      <Panel title="Listings by views">
        {rows.length ? (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-[#8592a3]"><th className="pb-3">Listing</th><th className="pb-3">Type</th><th className="pb-3 text-right">Views</th><th className="pb-3 text-right">Contact clicks</th></tr></thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id} className="border-t border-[#eceef1]"><td className="py-2.5 font-semibold">{x.title}</td><td className="py-2.5 text-xs text-muted">{x.kind === "vehicle" ? "car hire" : x.kind}</td><td className="py-2.5 text-right">{x.views}</td><td className="py-2.5 text-right">{x.clicks}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="py-6 text-center text-sm text-muted">No listing views in this period yet. Views are counted from today onwards.</p>
        )}
      </Panel>
    </>
  );
}
