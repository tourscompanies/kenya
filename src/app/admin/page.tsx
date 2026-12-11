import Link from "next/link";
import {
  Award, BadgeCheck, Building2, CalendarDays, CircleAlert, ClipboardCheck, Coins, Crown, FileCheck2, History, Inbox, MapPin, MessageSquareQuote,
  Package, PieChart, Sparkles, Star, TrendingUp, Trophy, UserPlus, Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, Initials, Panel, PanelLink, StatCard } from "@/components/dashboard/shell";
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
  const [ov, pendingCos, recentEnq, pendingRev, activity, samples, plansPending, verifPending, claimsPending] = await Promise.all([
    supabase.rpc("admin_overview", { from_ts: r.fromTs, to_ts: r.toTs }),
    supabase.from("companies").select("id, name, created_at, category:categories(name), location:locations(name)").eq("status", "pending").order("created_at").limit(5),
    can("enquiries.view") ? supabase.from("enquiries").select("id, name, kind, status, created_at, company:companies(name)").order("created_at", { ascending: false }).limit(5) : Promise.resolve({ data: [] }),
    supabase.from("reviews").select("id, name, rating, title, created_at").eq("status", "pending").order("created_at").limit(5),
    can("audit.view") ? supabase.from("audit_logs").select("id, action, entity, created_at, actor:profiles!audit_logs_actor_id_fkey(full_name, email)").order("created_at", { ascending: false }).limit(7) : Promise.resolve({ data: [] }),
    supabase.from("companies").select("id", { count: "exact", head: true }).eq("is_sample", true),
    supabase.from("memberships").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("verifications").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("listing_claims").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const o = (ov.data ?? {}) as Overview;
  const days = dayList(r.fromDay, r.toDay);
  const growth = days.map((d) => {
    const g = (o.registrations ?? []).find((x) => x.d === d);
    const e = (o.enquiries_by_day ?? []).find((x) => x.d === d);
    return { day: d, companies: g?.companies ?? 0, customers: g?.customers ?? 0, enquiries: e?.n ?? 0 };
  });
  const label = (s: string) => s.replace(/[._]/g, " ");
  const first = v.fullName ? v.fullName.split(" ")[0] : "";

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

  return (
    <>
      {/* Welcome banner */}
      <section className="relative isolate mb-6 overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,#075e53_0%,#0b7b6c_45%,#0d9482_100%)] p-6 text-white shadow-[0_24px_48px_-28px_#075e53] md:p-8">
        <svg aria-hidden viewBox="0 0 600 200" className="absolute -right-10 bottom-0 -z-10 h-full w-[70%] text-white/[0.07]"><path fill="currentColor" d="M0 200 L90 110 L140 150 L230 40 L320 130 L380 90 L470 160 L540 100 L600 140 L600 200Z" /></svg>
        <span className="absolute -right-16 -top-16 -z-10 size-64 rounded-full bg-[#EF4300]/25 blur-3xl" aria-hidden />
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b9ece3]">{new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Nairobi" })}</p>
            <h1 className="mt-1.5 text-[clamp(24px,3vw,34px)] font-extrabold leading-tight tracking-[-0.02em]">{greeting()}{first ? `, ${first}` : ""} 👋</h1>
            <p className="mt-1.5 text-sm text-white/80">
              {todo.length ? `You have ${todo.reduce((s, t) => s + (t.n ?? 0), 0)} things waiting for a decision.` : "Everything is up to date. Nothing is waiting for you."}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-1.5 ring-1 ring-white/15 backdrop-blur [&_select]:border-0 [&_select]:bg-white [&_select]:text-[#14231a] [&_input]:bg-white [&_input]:text-[#14231a]">
            <RangeFilter range={r.range} from={r.fromDay} to={r.toDay} />
          </div>
        </div>
        {todo.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2.5">
            {todo.map((t) => (
              <Link key={t.href} href={t.href} className="group flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-[#14231a] shadow-[0_8px_20px_-12px_#000] transition hover:-translate-y-0.5">
                <span className="grid size-8 place-items-center rounded-xl bg-[#fdeee6] text-[#EF4300]"><t.icon className="size-4" /></span>
                <span className="text-lg font-extrabold leading-none">{n(t.n)}</span>
                <span className="text-sm font-semibold text-[#56645b]">{t.label}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {sp.denied && <p className="mb-4 flex items-center gap-2 rounded-xl bg-accent-soft p-3 text-sm text-[#b83300]"><CircleAlert className="size-4" /> Your staff role doesn’t include that page.</p>}

      {/* KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard icon={Building2} label="Live companies" value={n(o.companies_approved)} hint={`${n(o.companies_new)} new · ${n(o.companies_verified)} licence checked`} href="/admin/companies?status=approved" />
        <StatCard icon={Package} tone="blue" label="Published listings" value={n((o.packages_published ?? 0) + (o.hotels_published ?? 0) + (o.vehicles_published ?? 0))} hint={`${n(o.packages_published)} tours · ${n(o.hotels_published)} hotels · ${n(o.vehicles_published)} cars`} href="/admin/packages" />
        <StatCard icon={Inbox} tone="accent" label="Enquiries in period" value={n(o.enquiries_period)} hint={`${n(o.bookings_period)} booking requests · ${n(o.enquiries_new)} unanswered`} href={can("enquiries.view") ? "/admin/enquiries" : undefined} />
        <StatCard icon={Users} tone="violet" label="Customers" value={n(o.customers_total)} hint={`${n(o.customers_new)} joined in period`} href="/admin/users?role=customer" />
        <StatCard icon={Coins} tone="amber" label="Top 100 revenue" value={formatKes(o.bids_revenue_period ?? 0)} hint={`${formatKes(o.bids_revenue_total ?? 0)} all time`} href={can("finance.view") ? "/admin/bids" : undefined} />
        <StatCard icon={Sparkles} tone="brand" label="Newsletter" value={n(o.newsletter)} hint="Subscribed readers" href={can("marketing.manage") ? "/admin/newsletter" : undefined} />
      </div>

      {/* Growth + categories */}
      <div className="mb-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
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
                    <span className="shrink-0 text-[11px] font-semibold text-[#9aa79e]">{formatDate(c.created_at.slice(0, 10))}</span>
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
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${e.kind === "booking" ? "bg-[#e3f4f1] text-[#0d9482]" : e.status === "new" ? "bg-[#fff4d9] text-[#b26b00]" : "bg-[#f1f3f0] text-[#7b887f]"}`}>{e.kind === "booking" ? "Booking" : e.status}</span>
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

      {/* Geography + activity + shortcuts */}
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr_360px]">
        <Panel title="Top counties" icon={MapPin}>{o.by_county?.length ? <BarList data={o.by_county} height={300} /> : <EmptyState text="No approved companies yet." />}</Panel>
        <Panel title="Staff activity" icon={History} action={can("audit.view") ? <PanelLink href="/admin/audit">All</PanelLink> : undefined}>
          {activity.data?.length ? (
            <ol className="relative ml-2 space-y-4 border-l-2 border-[#e7ece5] pl-5">
              {activity.data.map((a: { id: number; action: string; entity: string; created_at: string; actor: unknown }) => {
                const actor = a.actor as { full_name: string | null; email: string | null } | null;
                return (
                  <li key={a.id} className="relative text-sm">
                    <span className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-white bg-[#0d9482] ring-2 ring-[#e3f4f1]" />
                    <strong>{actor?.full_name || actor?.email || "Staff"}</strong> <span className="text-[#56645b]">{label(a.action)}</span> <span className="text-muted">· {a.entity}</span>
                    <span className="block text-[11px] text-[#9aa79e]">{new Date(a.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </li>
                );
              })}
            </ol>
          ) : <EmptyState icon={History} text="No staff actions recorded yet." />}
        </Panel>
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
                  <span className="text-[13px] font-bold">{l}</span>
                </Link>
              ))}
            </div>
          </Panel>
          {!!samples.count && can("settings.manage") && (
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
