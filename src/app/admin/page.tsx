import { pendingCount } from "@/lib/admin-counts";
import Link from "next/link";
import {
  ArrowUpRight, Award, BadgeCheck, Building2, CalendarDays, CircleAlert, ClipboardCheck, Coins, Crown, FileCheck2, Inbox, MapPin, MessageSquareQuote,
  Package, PieChart, Sparkles, Star, TrendingUp, Trophy, UserPlus, Users, FileDown, LineChartUp, RepeatMoney,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { EmptyState, Initials, Panel, PanelLink, StatCard } from "@/components/dashboard/shell";
import { RangeFilter } from "@/components/dashboard/range-filter";
import { BarList, Donut, TrendChart } from "@/components/dashboard/charts";
import { removeSampleData } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { dayList, resolveRange } from "@/lib/date-range";
import { formatDate, formatKes } from "@/lib/utils";
import { PERIODS } from "@/lib/plans";

type Overview = Record<string, number> & {
  by_county: { name: string; n: number }[];
  by_category: { name: string; n: number }[];
  registrations: { d: string; companies: number; customers: number }[];
  enquiries_by_day: { d: string; n: number }[];
};
type SP = Promise<{ range?: string; from?: string; to?: string; denied?: string }>;
const n = (x: number | undefined) => new Intl.NumberFormat("en-KE").format(x ?? 0);

function greeting() {
  const h = Number(new Date().toLocaleString("en-KE", { hour: "numeric", hour12: false, timeZone: "Africa/Nairobi" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function AdminHome({ searchParams }: { searchParams: SP }) {
  const v = await requirePerm("dashboard.view");
  const sp = await searchParams;
  const r = resolveRange(sp.range, sp.from, sp.to);
  const can = (p: string) => v.permissions.has(p);
  const supabase = await createClient();
  // Independent queries in parallel; an optional widget failing never blocks the page.
  const [ov, pendingCos, recentEnq, pendingRev, samples, plansPending, verifPending, claimsPending, activePlans, itinDownloads] = await Promise.all([
    supabase.rpc("admin_overview", { from_ts: r.fromTs, to_ts: r.toTs }),
    supabase.from("companies").select("id, name, created_at, category:categories(name), location:locations(name)").eq("status", "pending").order("created_at").limit(5),
    can("enquiries.view") ? supabase.from("enquiries").select("id, name, kind, status, created_at, company:companies(name)").order("created_at", { ascending: false }).limit(5) : Promise.resolve({ data: [] }),
    supabase.from("reviews").select("id, name, rating, title, created_at").eq("status", "pending").order("created_at").limit(5),
    supabase.from("companies").select("id", { count: "exact", head: true }).eq("is_sample", true),
    pendingCount("memberships"),
    pendingCount("verifications"),
    pendingCount("listing_claims"),
    can("finance.view") ? supabase.from("memberships").select("plan, period, amount, complimentary, ends_at").eq("status", "active") : Promise.resolve({ data: [] }),
    can("companies.view") ? supabase.from("itinerary_downloads").select("id", { count: "exact", head: true }).gte("created_at", r.fromTs).lt("created_at", r.toTs) : Promise.resolve({ count: 0 }),
  ]);
  const o = (ov.data ?? {}) as Overview;
  const days = dayList(r.fromDay, r.toDay);
  const growth = days.map((d) => {
    const g = (o.registrations ?? []).find((x) => x.d === d);
    const e = (o.enquiries_by_day ?? []).find((x) => x.d === d);
    return { day: d, companies: g?.companies ?? 0, customers: g?.customers ?? 0, enquiries: e?.n ?? 0 };
  });
  const first = v.fullName ? v.fullName.split(" ")[0] : "";

  // Recurring revenue from active, paid plans: each payment spread over the months it covers.
  // Lifetime deals and complimentary plans are one-off or free, so they don't count as recurring.
  const now = Date.now();
  const plans = ((activePlans.data ?? []) as { plan: string; period: string; amount: number | null; complimentary: boolean | null; ends_at: string | null }[])
    .filter((m) => !m.ends_at || new Date(m.ends_at).getTime() > now);
  const months = (p: string) => PERIODS.find((x) => x.id === p)?.months ?? 0;
  const paying = plans.filter((m) => !m.complimentary && (m.amount ?? 0) > 0 && months(m.period) > 0);
  const mrr = Math.round(paying.reduce((sum, m) => sum + (m.amount ?? 0) / months(m.period), 0));
  const comp = plans.length - paying.length;

  // What needs a decision today, in order of urgency.
  const todo = [
    { n: o.companies_pending, label: "companies to approve", href: "/admin/companies?status=pending", icon: FileCheck2, show: can("companies.view") },
    { n: o.enquiries_new, label: "unanswered enquiries", href: "/admin/enquiries?status=new", icon: Inbox, show: can("enquiries.view") },
    { n: o.reviews_pending, label: "reviews to moderate", href: "/admin/reviews", icon: Star, show: can("reviews.moderate") },
    { n: claimsPending.count ?? 0, label: "listing claims", href: "/admin/claims", icon: ClipboardCheck, show: can("companies.manage") },
    { n: verifPending.count ?? 0, label: "verification requests", href: "/admin/verifications", icon: BadgeCheck, show: can("companies.verify") },
    { n: o.bids_pending, label: "Top 100 bids to confirm", href: "/admin/bids", icon: Trophy, show: can("finance.view") },
    { n: plansPending.count ?? 0, label: "plan requests", href: "/admin/memberships", icon: Crown, show: can("finance.view") },
  ].filter((t) => t.show && (t.n ?? 0) > 0);

  const waiting = todo.reduce((sum, task) => sum + (task.n ?? 0), 0);
  const incomplete = [ov, plansPending, verifPending, claimsPending].some(result => result.error);

  return (
    <>
      <header className="mb-5">
        <p className="flex items-center gap-2 text-xs font-medium text-[#66756b]">
          <CalendarDays className="size-4" />
          {new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Nairobi" })}
        </p>
        <h1 className="mt-1 text-[clamp(24px,3vw,32px)] font-extrabold tracking-tight [overflow-wrap:anywhere]">{greeting()}{first ? `, ${first}` : ""}</h1>
      </header>

      {/* What needs a decision comes first */}
      <section className="mb-7" aria-labelledby="todo-title">
        <h2 id="todo-title" className="mb-3 text-lg font-extrabold tracking-tight text-[#123f35]">
          {incomplete ? "Some figures are unavailable. Refresh to try again." : waiting ? <>Needs your decision <span className="text-[#c23700]">· {n(waiting)}</span></> : "You’re all caught up"}
        </h2>
        {todo.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {todo.map(({ href, icon: Icon, label, n: count }, i) => (
              <li key={href}>
                <Link href={href} className={`group flex h-full flex-col gap-1 rounded-2xl bg-white p-4 ring-1 transition hover:-translate-y-0.5 ${i < 2 ? "ring-[#f6c9b4]" : "ring-[#e7ece5]"}`}>
                  <span className="flex items-center justify-between"><strong className="text-[28px] font-extrabold leading-none tabular-nums">{n(count)}</strong><Icon className="size-5 text-[#147865]" /></span>
                  <span className="text-sm font-semibold first-letter:uppercase">{label}</span>
                  <span className="mt-auto flex items-center gap-1 pt-1 text-xs font-bold text-[#0b7a6b]">Open <ArrowUpRight className="size-3.5" /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sp.denied && <p className="mb-4 flex items-center gap-2 rounded-xl bg-accent-soft p-3 text-sm text-[#b83300]"><CircleAlert className="size-4" /> Your staff role doesn’t include that page.</p>}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight text-[#123f35]">Performance overview</h2>
        <div className="min-w-0 max-w-full [&_form]:flex-wrap [&_input]:min-w-0">
          <RangeFilter range={r.range} from={r.fromDay} to={r.toDay} />
        </div>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-5 [&_p]:break-words [&_p]:tabular-nums max-sm:[&>*]:p-3 max-sm:[&_p:first-of-type]:text-xl [&_p+p]:text-[#596b62] max-sm:[&>*>div]:flex-col-reverse max-sm:[&>*>div]:gap-2">
        <StatCard icon={Building2} label="Live companies" value={n(o.companies_approved)} hint={`${n(o.companies_new)} new · ${n(o.companies_verified)} licence checked`} href="/admin/companies?status=approved" />
        <StatCard icon={Package} tone="blue" label="Listings" value={n((o.packages_published ?? 0) + (o.hotels_published ?? 0) + (o.vehicles_published ?? 0))} hint={`${n(o.packages_published)} tours · ${n(o.hotels_published)} hotels · ${n(o.vehicles_published)} cars`} href="/admin/packages" />
        <StatCard icon={Inbox} tone="accent" label="Enquiries" value={n(o.enquiries_period)} hint={`${n(o.bookings_period)} booking requests · ${n(o.enquiries_new)} unanswered`} href={can("enquiries.view") ? "/admin/enquiries" : undefined} />
        <StatCard icon={Users} tone="violet" label="Customers" value={n(o.customers_total)} hint={`${n(o.customers_new)} joined in period`} href="/admin/users?role=customer" />
        <StatCard icon={Coins} tone="amber" label="Top 100 revenue" value={formatKes(o.bids_revenue_period ?? 0)} hint={`${formatKes(o.bids_revenue_total ?? 0)} all time`} href={can("finance.view") ? "/admin/bids" : undefined} />
        {can("finance.view") && <StatCard icon={RepeatMoney} tone="brand" label="MRR" value={formatKes(mrr)} hint={`${n(paying.length)} paying plans${comp ? ` · ${n(comp)} free or lifetime` : ""}`} href="/admin/memberships?status=active" />}
        {can("finance.view") && <StatCard icon={LineChartUp} tone="brand" label="ARR" value={formatKes(mrr * 12)} hint="MRR × 12, at today’s plans" href="/admin/memberships?status=active" />}
        {can("companies.view") && <StatCard icon={FileDown} tone="accent" label="Itinerary downloads" value={n(itinDownloads.count ?? 0)} hint="PDFs by signed-in travellers" href={`/admin/itineraries?range=${r.range}`} />}
        <StatCard icon={Sparkles} tone="brand" label="Newsletter" value={n(o.newsletter)} hint="Subscribed readers" href={can("marketing.manage") ? "/admin/newsletter" : undefined} />
      </div>

      {/* Growth + categories */}
      <div className="mb-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Registrations & enquiries" icon={TrendingUp}>
          <TrendChart data={growth} height={290} series={[{ key: "companies", label: "Company sign-ups" }, { key: "customers", label: "Customer sign-ups" }, { key: "enquiries", label: "Enquiries" }]} />
        </Panel>
        <Panel title="Companies by category" icon={PieChart}>{o.by_category?.length ? <Donut data={o.by_category} height={290} /> : <EmptyState text="No approved companies yet." />}</Panel>
      </div>

      {/* Work queues */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Waiting for approval" icon={FileCheck2} action={<PanelLink href="/admin/companies?status=pending">Review</PanelLink>}>
          {pendingCos.data?.length ? (
            <ul className="-mx-2 space-y-1">
              {pendingCos.data.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/companies/${c.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-[#f5f8f4]">
                    <Initials name={c.name} />
                    <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{c.name}</strong><span className="flex items-center gap-1 text-xs text-muted"><MapPin className="size-3" />{(c.location as unknown as { name: string } | null)?.name ?? "No town"} · {(c.category as unknown as { name: string } | null)?.name ?? "No category"}</span></span>
                    <span className="shrink-0 text-xs font-semibold text-[#9aa79e]">{formatDate(c.created_at.slice(0, 10))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={FileCheck2} text="Nothing waiting for approval." />}
        </Panel>
        <Panel title="Recent enquiries" icon={Inbox} action={can("enquiries.view") ? <PanelLink href="/admin/enquiries">All</PanelLink> : undefined}>
          {recentEnq.data?.length ? (
            <ul className="-mx-2 space-y-1">
              {recentEnq.data.map((e: { id: string; name: string; kind: string; status: string; created_at: string; company: unknown }) => (
                <li key={e.id}>
                  <Link href={`/admin/enquiries/${e.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-[#f5f8f4]">
                    <Initials name={e.name} />
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-sm">{e.name}</strong>
                      <span className="block truncate text-xs text-muted">to {(e.company as { name: string } | null)?.name ?? "—"}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide ${e.kind === "booking" ? "bg-[#e3f4f1] text-[#0d9482]" : e.status === "new" ? "bg-[#fff4d9] text-[#b26b00]" : "bg-[#f1f3f0] text-[#7b887f]"}`}>{e.kind === "booking" ? "Booking" : e.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={Inbox} text={can("enquiries.view") ? "No enquiries yet." : "Your role can’t view enquiries."} />}
        </Panel>
        <Panel title="Reviews to moderate" icon={MessageSquareQuote} action={<PanelLink href="/admin/reviews">Moderate</PanelLink>}>
          {pendingRev.data?.length ? (
            <ul className="-mx-2 space-y-1">
              {pendingRev.data.map((x) => (
                <li key={x.id} className="flex items-center gap-3 rounded-xl px-2 py-2">
                  <Initials name={x.name} />
                  <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{x.name}</strong><span className="block truncate text-xs text-muted">{x.title ?? formatDate(x.created_at.slice(0, 10))}</span></span>
                  <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-[#fff4d9] px-2 py-0.5 text-xs font-extrabold text-[#8a5a00]">{x.rating}<Star className="size-3 fill-[#f4b400] text-[#f4b400]" /></span>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={Star} text="No reviews waiting." />}
        </Panel>
      </div>

      {/* Geography + shortcuts */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel title="Top counties" icon={MapPin}>{o.by_county?.length ? <BarList data={o.by_county} height={300} /> : <EmptyState text="No approved companies yet." />}</Panel>
        <div className="space-y-6">
          <Panel title="Shortcuts" icon={Sparkles}>
            <div className="grid grid-cols-2 gap-2.5">
              {([
                ["/admin/companies/new", "Add company", Building2, "bg-[#e3f4f1] text-[#0d9482]"],
                ["/admin/listings?t=companies", "Feature", Crown, "bg-[#fff4d9] text-[#b26b00]"],
                ["/admin/bids", "Top 100", Trophy, "bg-[#fdeee6] text-[#EF4300]"],
                ["/admin/badges", "Badges", Award, "bg-[#f0ebfe] text-[#6d4ad8]"],
                ["/admin/experts/new", "Add expert", UserPlus, "bg-[#e8f1fe] text-[#2f6fd6]"],
                ["/admin/posts/new", "New blog post", CalendarDays, "bg-[#e3f4f1] text-[#0d9482]"],
              ] as const).map(([href, l, Icon, tone]) => (
                <Link key={href} href={href} className="group flex flex-col items-start gap-2 rounded-2xl bg-[#f8faf7] p-3.5 ring-1 ring-[#eef2ec] transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_12px_24px_-16px_#0b2a1c59]">
                  <span className={`grid size-9 place-items-center rounded-xl ${tone}`}><Icon className="size-[18px]" /></span>
                  <span className="text-[14px] font-bold">{l}</span>
                </Link>
              ))}
            </div>
          </Panel>
          {Boolean(samples.count) && can("settings.manage") && (
            <Panel title="Sample data">
              <p className="mb-4 text-sm text-muted">{samples.count} sample companies (with their packages, hotels, vehicles and bids) are on the site. Remove them before launch.</p>
              <form action={removeSampleData}><Button variant="destructive">Remove all sample listings</Button></form>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
