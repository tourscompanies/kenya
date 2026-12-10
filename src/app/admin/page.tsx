import Link from "next/link";
import { Building2, CarFront, CircleAlert, FileCheck2, Inbox, Package, Plus, Star, Trophy, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel, StatCard } from "@/components/dashboard/shell";
import { RangeFilter } from "@/components/dashboard/range-filter";
import { BarList, Donut, TrendChart } from "@/components/dashboard/charts";
import { removeSampleData } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { dayList, resolveRange } from "@/lib/date-range";
import { formatDate, formatKes } from "@/lib/utils";

type Overview = Record<string, number> & {
  by_county: { name: string; n: number }[];
  by_category: { name: string; n: number }[];
  registrations: { d: string; companies: number; customers: number }[];
  enquiries_by_day: { d: string; n: number }[];
};
type SP = Promise<{ range?: string; from?: string; to?: string; denied?: string }>;
const n = (x: number | undefined) => new Intl.NumberFormat("en-KE").format(x ?? 0);

export default async function AdminHome({ searchParams }: { searchParams: SP }) {
  const v = await requirePerm("dashboard.view");
  const sp = await searchParams;
  const r = resolveRange(sp.range, sp.from, sp.to);
  const supabase = await createClient();
  // Independent queries in parallel; an optional widget failing never blocks the page.
  const [ov, events, pendingCos, recentEnq, pendingRev, activity, samples] = await Promise.all([
    supabase.rpc("admin_overview", { from_ts: r.fromTs, to_ts: r.toTs }),
    supabase.rpc("platform_stats", { from_day: r.fromDay, to_day: r.toDay }),
    supabase.from("companies").select("id, name, created_at, category:categories(name), location:locations(name)").eq("status", "pending").order("created_at").limit(6),
    v.permissions.has("enquiries.view") ? supabase.from("enquiries").select("id, name, kind, created_at, company:companies(name)").order("created_at", { ascending: false }).limit(6) : Promise.resolve({ data: [] }),
    supabase.from("reviews").select("id, name, rating, created_at").eq("status", "pending").order("created_at").limit(5),
    v.permissions.has("audit.view") ? supabase.from("audit_logs").select("id, action, entity, created_at, actor:profiles!audit_logs_actor_id_fkey(full_name, email)").order("created_at", { ascending: false }).limit(8) : Promise.resolve({ data: [] }),
    supabase.from("companies").select("id", { count: "exact", head: true }).eq("is_sample", true),
  ]);
  const o = (ov.data ?? {}) as Overview;
  const ev = (events.data ?? []) as { day: string; event: string; n: number }[];
  const sum = (e: string) => ev.filter((x) => x.event === e).reduce((s, x) => s + Number(x.n), 0);
  const days = dayList(r.fromDay, r.toDay);
  const traffic = days.map((d) => ({
    day: d,
    views: ev.filter((x) => x.day === d && x.event.endsWith("_view")).reduce((s, x) => s + Number(x.n), 0),
    clicks: ev.filter((x) => x.day === d && x.event.endsWith("_click")).reduce((s, x) => s + Number(x.n), 0),
  }));
  const growth = days.map((d) => {
    const g = (o.registrations ?? []).find((x) => x.d === d);
    const e = (o.enquiries_by_day ?? []).find((x) => x.d === d);
    return { day: d, companies: g?.companies ?? 0, customers: g?.customers ?? 0, enquiries: e?.n ?? 0 };
  });
  const label = (s: string) => s.replace(/[._]/g, " ");

  return (
    <>
      <PageTitle title={`Welcome back${v.fullName ? `, ${v.fullName.split(" ")[0]}` : ""}`} text="Platform activity for the selected period. Every figure comes from live records.">
        <RangeFilter range={r.range} from={r.fromDay} to={r.toDay} />
      </PageTitle>
      {sp.denied && <p className="mb-4 flex items-center gap-2 rounded-lg bg-accent-soft p-3 text-sm text-[#a51b21]"><CircleAlert className="size-4" /> Your staff role doesn’t include that page.</p>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Live companies" value={n(o.companies_approved)} hint={`${n(o.companies_new)} new in period · ${n(o.companies_verified)} licence checked`} href="/admin/companies?status=approved" />
        <StatCard label="Pending registrations" value={n(o.companies_pending)} tone="amber" hint={`${n(o.companies_rejected)} need changes`} href="/admin/companies?status=pending" />
        <StatCard label="Published packages" value={n(o.packages_published)} tone="blue" hint={`${n(o.packages_draft)} drafts · ${n(o.hotels_published)} hotels · ${n(o.vehicles_published)} vehicles`} />
        <StatCard label="Enquiries in period" value={n(o.enquiries_period)} tone="accent" hint={`${n(o.bookings_period)} booking requests · ${n(o.enquiries_new)} unanswered overall`} href={v.permissions.has("enquiries.view") ? "/admin/enquiries" : undefined} />
        <StatCard label="Customers" value={n(o.customers_total)} hint={`${n(o.customers_new)} new in period`} href="/admin/users?role=customer" />
        <StatCard label="Listing views" value={n(sum("company_view") + sum("package_view") + sum("hotel_view") + sum("vehicle_view"))} tone="blue" hint={`${n(sum("company_view"))} profiles · ${n(sum("package_view"))} packages`} />
        <StatCard label="Contact clicks" value={n(sum("whatsapp_click") + sum("phone_click") + sum("website_click"))} tone="accent" hint={`${n(sum("whatsapp_click"))} WhatsApp · ${n(sum("phone_click"))} phone · ${n(sum("website_click"))} website`} />
        <StatCard label="Top 100 revenue" value={formatKes(o.bids_revenue_period ?? 0)} tone="amber" hint={`${formatKes(o.bids_revenue_total ?? 0)} all time · ${n(o.bids_pending)} awaiting payment`} href={v.permissions.has("finance.view") ? "/admin/bids" : undefined} />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Registrations & enquiries">
          <TrendChart data={growth} series={[{ key: "companies", label: "Company sign-ups" }, { key: "customers", label: "Customer sign-ups" }, { key: "enquiries", label: "Enquiries" }]} />
        </Panel>
        <Panel title="Website engagement">
          <TrendChart data={traffic} series={[{ key: "views", label: "Listing views" }, { key: "clicks", label: "Contact clicks" }]} />
          <p className="mt-2 text-[11px] text-muted">First-party counts: one view per visitor, listing and day. Full traffic sources are in Google Analytics.</p>
        </Panel>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Companies by county">{o.by_county?.length ? <BarList data={o.by_county} /> : <Empty text="No approved companies yet." />}</Panel>
        <Panel title="Companies by category">{o.by_category?.length ? <Donut data={o.by_category} /> : <Empty text="No approved companies yet." />}</Panel>
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Pending approvals" action={<Link href="/admin/companies?status=pending" className="text-sm font-bold text-brand hover:underline">Review</Link>}>
          {pendingCos.data?.length ? (
            <ul className="divide-y divide-[#eceef1] text-sm">
              {pendingCos.data.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                  <span className="min-w-0"><strong className="block truncate">{c.name}</strong><span className="text-xs text-muted">{(c.category as unknown as { name: string } | null)?.name ?? "—"} · {(c.location as unknown as { name: string } | null)?.name ?? "—"}</span></span>
                  <span className="shrink-0 text-xs text-muted">{formatDate(c.created_at.slice(0, 10))}</span>
                </li>
              ))}
            </ul>
          ) : <Empty text="Nothing waiting for approval." />}
        </Panel>
        <Panel title="Recent enquiries" action={v.permissions.has("enquiries.view") ? <Link href="/admin/enquiries" className="text-sm font-bold text-brand hover:underline">All</Link> : undefined}>
          {recentEnq.data?.length ? (
            <ul className="divide-y divide-[#eceef1] text-sm">
              {recentEnq.data.map((e: { id: string; name: string; kind: string; created_at: string; company: unknown }) => (
                <li key={e.id} className="py-2.5">
                  <strong>{e.name}</strong> {e.kind === "booking" && <span className="rounded bg-brand px-1.5 text-[10px] font-bold text-white">Booking</span>}
                  <span className="block text-xs text-muted">to {(e.company as { name: string } | null)?.name} · {formatDate(e.created_at.slice(0, 10))}</span>
                </li>
              ))}
            </ul>
          ) : <Empty text={v.permissions.has("enquiries.view") ? "No enquiries yet." : "Your role can’t view enquiries."} />}
        </Panel>
        <Panel title="Reviews to moderate" action={<Link href="/admin/reviews" className="text-sm font-bold text-brand hover:underline">Moderate</Link>}>
          {pendingRev.data?.length ? (
            <ul className="divide-y divide-[#eceef1] text-sm">
              {pendingRev.data.map((x) => <li key={x.id} className="flex justify-between py-2.5"><span>{x.name}</span><span className="flex items-center gap-1 font-bold">{x.rating}<Star className="size-3.5 fill-[#f4b400] text-[#f4b400]" /></span></li>)}
            </ul>
          ) : <Empty text="No reviews waiting." />}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Panel title="Administrative activity" action={v.permissions.has("audit.view") ? <Link href="/admin/audit" className="text-sm font-bold text-brand hover:underline">All activity</Link> : undefined}>
          {activity.data?.length ? (
            <ul className="space-y-3 text-sm">
              {activity.data.map((a: { id: number; action: string; entity: string; created_at: string; actor: unknown }) => {
                const actor = a.actor as { full_name: string | null; email: string | null } | null;
                return (
                  <li key={a.id} className="flex gap-3">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />
                    <span><strong>{actor?.full_name || actor?.email || "Staff"}</strong> <span className="text-muted">{label(a.action)} · {a.entity}</span><span className="block text-xs text-[#a1acb8]">{new Date(a.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}</span></span>
                  </li>
                );
              })}
            </ul>
          ) : <Empty text="No staff actions recorded yet." />}
        </Panel>
        <div className="space-y-6">
          <Panel title="Quick actions">
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                ["/admin/companies?status=pending", "Review companies", FileCheck2],
                ["/admin/packages", "Moderate packages", Package],
                ["/admin/bids", "Confirm bids", Trophy],
                ["/admin/reviews", "Moderate reviews", Star],
                ["/admin/experts/new", "Add expert", UserPlus],
                ["/admin/listings?t=vehicles", "Feature car hire", CarFront],
                ["/admin/enquiries", "Enquiries", Inbox],
                ["/admin/counties", "County images", Building2],
              ].map(([href, l, I]) => {
                const Icon = I as typeof Plus;
                return <Link key={href as string} href={href as string} className="flex items-center gap-2 rounded-lg border border-line p-3 font-semibold hover:border-brand hover:bg-brand-mint"><Icon className="size-4 text-brand" />{l as string}</Link>;
              })}
            </div>
          </Panel>
          {!!samples.count && v.permissions.has("settings.manage") && (
            <Panel title="Sample data">
              <p className="mb-4 text-sm text-muted">{samples.count} sample companies (with their packages, hotels, vehicles and bids) are on the site so it doesn’t look empty. Remove them before launch.</p>
              <form action={removeSampleData}><Button variant="destructive">Remove all sample listings</Button></form>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-muted">{text}</p>;
}
