import { PaymentNotice } from "@/components/dashboard/paystack";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, BadgeCheck, BedDouble, CalendarDays, CarFront, Check, CircleAlert, Crown, Eye, ExternalLink, Image as ImageIcon, Inbox, MousePointerClick,
  Package, Plus, Rocket, Sparkles, Trophy,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { EmptyState, Initials, PageTitle, Panel, PanelLink, StatCard } from "@/components/dashboard/shell";
import { VerifiedTick } from "@/components/site/verified-tick";
import { getViewer } from "@/lib/viewer";
import { newEnquiryCount } from "@/lib/company-enquiries";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";
import { myCompany } from "@/lib/preview";

const statusText = { pending: "Waiting for review", approved: "Live on the site", rejected: "Changes needed" } as const;

export default async function DashboardHome({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const [supabase, viewer, own] = await Promise.all([createClient(), getViewer(), myCompany()]);
  const first = viewer?.fullName.split(" ")[0];

  if (!own)
    return (
      <>
        <PageTitle title={`Welcome${first ? `, ${first}` : ""}`} text="Let’s get your business in front of travellers." />
        <section className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,#075e53,#0d9482)] p-5 text-white sm:p-8 md:p-10">
          <Rocket className="absolute -right-6 -top-6 size-48 rotate-12 text-white/10" aria-hidden />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b9ece3]">Step 1 of 3</p>
          <h2 className="mt-2 max-w-lg text-2xl sm:text-3xl font-extrabold leading-tight">Create your company profile</h2>
          <p className="mb-6 mt-2 max-w-xl text-white/80">Add your details, services and contact email. Once our team approves it, your profile, tours, stays and cars appear on the site and travellers can enquire for free.</p>
          <Button asChild variant="accent" className="h-12 rounded-xl px-3 sm:px-6"><Link href="/dashboard/company/profile">Create company profile <ArrowRight /></Link></Button>
        </section>
      </>
    );

  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
  // Everything in one round trip: the company id is already known from the sign-in check
  const [{ data: company }, pk, enq, newEnq, deps, stats, planLevel, latestPlan, ho, ve] = await Promise.all([
    supabase.from("companies").select("id, name, slug, status, logo_url, cover_url, description, phone, email, whatsapp, website, verified_until, location_id, category_id").eq("id", own.id).maybeSingle(),
    supabase.from("packages").select("id, status").eq("company_id", own.id),
    supabase.from("enquiries").select("id, name, email, status, kind, created_at, travellers, travel_date, package:packages(title), hotel:hotels(name), vehicle:vehicles(name)").eq("company_id", own.id).order("created_at", { ascending: false }).limit(6),
    newEnquiryCount(own.id),
    supabase.from("departures").select("id, packages!inner(company_id)", { count: "exact", head: true }).eq("packages.company_id", own.id).gte("start_date", today),
    supabase.rpc("company_stats", { cid: own.id, from_day: monthAgo, to_day: today }),
    supabase.rpc("plan_level", { cid: own.id }),
    supabase.from("memberships").select("plan, status, ends_at").eq("company_id", own.id).in("status", ["pending", "active"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("hotels").select("id", { count: "exact", head: true }).eq("company_id", own.id),
    supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("company_id", own.id),
  ]);
  if (!company) return null;
  const level = Number(planLevel.data ?? 0);
  const planName = PLAN_LEVEL_NAMES[level] ?? "Free";
  const ev = (stats.data ?? []) as { event: string; n: number }[];
  const views30 = ev.filter((x) => x.event.endsWith("_view")).reduce((s, x) => s + Number(x.n), 0);
  const clicks30 = ev.filter((x) => x.event.endsWith("_click")).reduce((s, x) => s + Number(x.n), 0);
  const published = (pk.data ?? []).filter((p) => p.status === "published").length;
  const listings = published + (ho.count ?? 0) + (ve.count ?? 0);
  const verified = !!company.verified_until && new Date(company.verified_until) > new Date();

  // Profile strength: each item makes the listing more likely to get enquiries.
  const steps = [
    { done: !!company.description && company.description.length > 80, label: "Write a description", href: "/dashboard/company/profile" },
    { done: !!company.logo_url, label: "Upload your logo", href: "/dashboard/company/profile" },
    { done: !!company.cover_url, label: "Add a cover photo", href: "/dashboard/company/profile" },
    { done: !!(company.phone || company.whatsapp), label: "Add a phone or WhatsApp number", href: "/dashboard/company/profile" },
    { done: listings > 0, label: "Add a tour, stay or car", href: "/dashboard/company/packages/new" },
    { done: verified, label: "Get the Verified blue tick", href: "/dashboard/company/verification" },
  ];
  const done = steps.filter((s) => s.done).length;
  const pct = Math.round((done / steps.length) * 100);

  return (
    <>
      <PaymentNotice reference={(await searchParams).reference} />
      {/* Business banner */}
      <section className="relative isolate mb-5 overflow-hidden rounded-3xl bg-[#063f37] text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[url('/hero/hero-safari-1024.avif')] bg-cover bg-[65%_52%]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#053e36] via-[#073e36]/85 to-[#053e36]/30 sm:via-[#073e36]/70 sm:to-transparent" />
        <div className="flex flex-col items-start gap-5 p-5 sm:p-8">
          <div className="flex min-w-0 max-w-full items-start gap-3 sm:items-center sm:gap-5">
            <span className="relative grid size-11 sm:size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white text-xl font-extrabold text-[#0d9482] ring-4 ring-white/20">
              {company.logo_url ? <Image src={company.logo_url} alt="" fill sizes="64px" className="object-cover" /> : company.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/90">Welcome back{first ? `, ${first}` : ""}</p>
              <h1 className="mt-1 flex items-center gap-2 text-[clamp(20px,2.6vw,32px)] font-bold tracking-tight leading-tight">{company.name}{verified && <VerifiedTick size={24} className="max-sm:[&_[role=tooltip]]:left-auto max-sm:[&_[role=tooltip]]:right-0 max-sm:[&_[role=tooltip]]:translate-x-0" />}</h1>
              <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                <span className={`rounded-full px-2.5 py-1 ${company.status === "approved" ? "bg-white text-[#0d9482]" : "bg-[#fff4d9] text-[#8a5a00]"}`}>● {statusText[company.status as keyof typeof statusText]}</span>
                <span className="flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1"><Crown className="size-3.5" /> {planName} plan</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 max-[360px]:[&_a]:px-2">
            {company.status === "approved" && <Link href={`/companies/${company.slug}`} target="_blank" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#073e36]/70 px-3 text-xs font-semibold ring-1 ring-white/25 hover:bg-white/25">View profile <ExternalLink className="size-4" /></Link>}
            <Link href="/dashboard/company/packages/new" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-3 text-xs font-bold text-[#065d52] hover:bg-[#e3f4f1]"><Plus className="size-4" /> Add a tour</Link>
          </div>
        </div>
      </section>

      {company.status !== "approved" && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-[#f3dcaa] bg-[#fff8ea] p-4 text-sm">
          <CircleAlert className="size-5 shrink-0 text-[#b26b00]" />
          <p>{company.status === "pending" ? "Your profile is waiting for review. You can add packages and dates now; they’ll go live when your company is approved." : "Your profile needs changes before it can go live. Update it and save to send it for review again."}</p>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 [&_p+p]:text-[#53685f] max-sm:[&>*]:p-3 max-sm:[&>*>div]:flex-col-reverse max-sm:[&>*>div]:gap-2 max-sm:[&_p:first-of-type]:text-2xl">
        <StatCard icon={Inbox} tone="accent" label="New enquiries" value={newEnq.count ?? 0} hint="Waiting for your reply" href="/dashboard/company/enquiries" />
        <StatCard icon={Eye} tone="blue" label="Page views" value={views30.toLocaleString("en-KE")} hint="Last 30 days" href="/dashboard/company/analytics" />
        <StatCard icon={MousePointerClick} tone="violet" label="Contact clicks" value={clicks30.toLocaleString("en-KE")} hint="Last 30 days" href="/dashboard/company/analytics" />
        <StatCard icon={CalendarDays} tone="brand" label="Upcoming trips" value={deps.count ?? 0} hint={`${published} published tours · ${(pk.data ?? []).length - published} drafts`} href="/dashboard/company/packages" />
      </div>

      <div className="mb-6 grid gap-5 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel title="Latest enquiries" icon={Inbox} action={<PanelLink href="/dashboard/company/enquiries">View all</PanelLink>}>
          {enq.data?.length ? (
            <ul className="-mx-2 space-y-1">
              {enq.data.map((e) => {
                const about = (e.package as unknown as { title: string } | null)?.title ?? (e.hotel as unknown as { name: string } | null)?.name ?? (e.vehicle as unknown as { name: string } | null)?.name ?? "General enquiry";
                return (
                  <li key={e.id}>
                    <Link href="/dashboard/company/enquiries" className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[#f5f8f4]">
                      <Initials name={e.name} />
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-sm">{e.name}</strong>
                        <span className="block truncate text-xs text-muted">{about}{e.travellers ? ` · ${e.travellers} pax` : ""}{e.travel_date ? ` · ${formatDate(e.travel_date)}` : ""}</span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${e.status === "new" ? "bg-[#fff4d9] text-[#b26b00]" : e.status === "replied" ? "bg-[#e3f4f1] text-[#0d9482]" : "bg-[#f1f3f0] text-[#7b887f]"}`}>{e.status === "new" ? "Reply" : e.status}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState icon={Inbox} text="No enquiries yet. They appear here, and in your email, when travellers contact you." />}
        </Panel>

        <Panel title="Profile strength" icon={Sparkles}>
          <div className="mb-4 flex items-center gap-4">
            <div className="relative grid size-20 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#0d9482 ${pct * 3.6}deg, #e9efe7 0deg)` }}>
              <span className="grid size-[64px] place-items-center rounded-full bg-white text-lg font-extrabold">{pct}%</span>
            </div>
            <p className="text-sm text-[#56645b]">{pct === 100 ? "Your profile is complete. Great work!" : "Complete profiles get more enquiries. Finish these steps:"}</p>
          </div>
          <ul className="space-y-1.5">
            {steps.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${s.done ? "text-[#7b887f]" : "bg-[#f8faf7] font-semibold hover:bg-[#e3f4f1]"}`}>
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full ${s.done ? "bg-[#0d9482] text-white" : "border-2 border-[#cfd9cc]"}`}>{s.done && <Check className="size-3.5" />}</span>
                  <span className={s.done ? "line-through" : ""}>{s.label}</span>
                  {!s.done && <ArrowRight className="ml-auto size-4 text-[#9aa79e]" />}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Link href="/pricing" className="group relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#ffd76a,#f4b400_55%,#e08a00)] p-5 text-[#3d2600] shadow-[0_16px_32px_-20px_#e08a00]">
          <Crown className="absolute -right-3 -top-3 size-24 text-white/25" aria-hidden />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em]">Your plan · {planName}</p>
          <p className="mt-1 text-xl font-extrabold">{level >= 2 ? "You’re featured" : "Get featured"}</p>
          <p className="mt-1 text-sm text-[#5c3d00]">{latestPlan.data?.status === "pending" ? `${latestPlan.data.plan} requested, awaiting payment.` : latestPlan.data?.ends_at ? `Renews by ${formatDate(latestPlan.data.ends_at.slice(0, 10))}.` : level >= 2 ? "Your badge and featured placement are live." : "Gold and Platinum appear first with a plan badge."}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold">See plans <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
        </Link>
        <Link href="/dashboard/company/top-100" className="group relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#b83300,#EF4300)] p-5 text-white shadow-[0_16px_32px_-20px_#EF4300]">
          <Trophy className="absolute -right-3 -top-3 size-24 text-white/15" aria-hidden />
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-white/80">Top 100</p>
          <p className="mt-1 text-xl font-extrabold">Claim a top rank</p>
          <p className="mt-1 text-sm text-white/80">Bid for a place on the overall, category or county board.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold">Place a bid <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
        </Link>
        <Panel title="Add a listing" icon={Plus}>
          <div className="grid grid-cols-3 gap-1 sm:gap-2.5">
            {([
              ["/dashboard/company/packages/new", "Tour", Package, "bg-[#e3f4f1] text-[#0d9482]"],
              ["/dashboard/company/hotels/new", "Stay", BedDouble, "bg-[#e8f1fe] text-[#2f6fd6]"],
              ["/dashboard/company/vehicles/new", "Car", CarFront, "bg-[#fff4d9] text-[#b26b00]"],
            ] as const).map(([href, l, Icon, tone]) => (
              <Link key={href} href={href} className="flex flex-col items-center gap-2 rounded-2xl bg-[#f8faf7] p-3 text-center ring-1 ring-[#eef2ec] transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_12px_24px_-16px_#0b2a1c59]">
                <span className={`grid size-10 place-items-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
                <span className="text-[13px] font-bold">{l}</span>
              </Link>
            ))}
          </div>
          {!verified && <Link href="/dashboard/company/verification" className="mt-3 flex items-center gap-2 rounded-xl bg-[#e8f1fe] px-3 py-2.5 text-sm font-bold text-[#1d5fbf]"><BadgeCheck className="size-4" /> Get the Verified blue tick <ArrowRight className="ml-auto size-4" /></Link>}
          {!company.cover_url && <Link href="/dashboard/company/profile" className="mt-2 flex items-center gap-2 rounded-xl bg-[#f8faf7] px-3 py-2.5 text-sm font-bold text-[#56645b]"><ImageIcon className="size-4" /> Add a cover photo <ArrowRight className="ml-auto size-4" /></Link>}
        </Panel>
      </div>
    </>
  );
}
