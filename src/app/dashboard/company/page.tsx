import { siteUrl } from "@/lib/utils";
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

export default async function DashboardHome({ searchParams }: { searchParams: Promise<{ reference?: string; claimed?: string }> }) {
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
          <Button asChild variant="accent" className="h-12 rounded-xl px-3 sm:px-6"><Link prefetch={false} href="/dashboard/company/profile">Create company profile <ArrowRight /></Link></Button>
        </section>
      </>
    );

  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
  // Everything in one round trip: the company id is already known from the sign-in check
  const [{ data: company }, pk, enq, newEnq, deps, stats, planLevel, latestPlan, ho, ve] = await Promise.all([
    supabase.from("companies").select("id, name, slug, status, referral_code, logo_url, cover_url, description, phone, email, whatsapp, website, verified_until, location_id, category_id").eq("id", own.id).maybeSingle(),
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
      {(await searchParams).claimed && <p role="status" className="mb-4 rounded-xl bg-[#e3f4f1] p-4 text-sm font-semibold text-[#0b7b6c]">Your listing is now yours. Add your packages and group departure dates so travellers can book you on WhatsApp.</p>}
      {/* Business header: compact, so enquiries and numbers sit above the fold */}
      <section className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-[#e7ece5] sm:gap-4 sm:p-5">
        <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#e3f4f1] text-base font-extrabold text-[#0d9482] sm:size-14">
          {company.logo_url ? <Image src={company.logo_url} alt="" fill sizes="56px" className="object-cover" /> : company.name.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-[#66756b]">Welcome back{first ? `, ${first}` : ""}</p>
          <h1 className="flex items-center gap-1.5 truncate text-[clamp(18px,2.2vw,26px)] font-extrabold leading-tight tracking-tight">{company.name}{verified && <VerifiedTick size={20} className="max-sm:[&_[role=tooltip]]:left-auto max-sm:[&_[role=tooltip]]:right-0 max-sm:[&_[role=tooltip]]:translate-x-0" />}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs font-bold">
            <span className={company.status === "approved" ? "text-[#0b6e61]" : "text-[#8a5a00]"}>● {statusText[company.status as keyof typeof statusText]}</span>
            <span className="text-[#66756b]">· {planName} plan</span>
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          {company.status === "approved" && <Link prefetch={false} href={`/companies/${company.slug}`} target="_blank" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#d9d6cc] px-3 text-sm font-semibold hover:border-[#0d9482] sm:flex-none">View profile <ExternalLink className="size-4" /></Link>}
          <Link prefetch={false} href="/dashboard/company/packages/new" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0d9482] px-4 text-sm font-bold text-white hover:bg-[#0b7b6c] sm:flex-none"><Plus className="size-4" /> Add a tour</Link>
        </div>
      </section>

      {company.status !== "approved" && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-[#f3dcaa] bg-[#fff8ea] p-4 text-sm">
          <CircleAlert className="size-5 shrink-0 text-[#b26b00]" />
          <p>{company.status === "pending" ? "Your profile is waiting for review. You can add packages and dates now; they’ll go live when your company is approved." : "Your profile needs changes before it can go live. Update it and save to send it for review again."}</p>
        </div>
      )}

      {(newEnq.count ?? 0) > 0 && (
        <Link prefetch={false} href="/dashboard/company/enquiries" className="mb-4 flex items-center gap-4 rounded-2xl bg-[#14231f] p-4 text-white transition hover:bg-[#1d302b] sm:p-5">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#EF4300] text-xl font-extrabold">{newEnq.count}</span>
          <span className="min-w-0 flex-1"><strong className="block text-base sm:text-lg">{newEnq.count === 1 ? "Enquiry waiting for your reply" : "Enquiries waiting for your reply"}</strong><span className="block text-sm text-[#c9d4d0]">Quick replies win more bookings.</span></span>
          <ArrowRight className="size-5 shrink-0" />
        </Link>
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
                    <Link prefetch={false} href="/dashboard/company/enquiries" className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[#f5f8f4]">
                      <Initials name={e.name} />
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-sm">{e.name}</strong>
                        <span className="block truncate text-xs text-muted">{about}{e.travellers ? ` · ${e.travellers} pax` : ""}{e.travel_date ? ` · ${formatDate(e.travel_date)}` : ""}</span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide ${e.status === "new" ? "bg-[#fff4d9] text-[#b26b00]" : e.status === "replied" ? "bg-[#e3f4f1] text-[#0d9482]" : "bg-[#f1f3f0] text-[#7b887f]"}`}>{e.status === "new" ? "Reply" : e.status}</span>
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
                <Link prefetch={false} href={s.href} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${s.done ? "text-[#7b887f]" : "bg-[#f8faf7] font-semibold hover:bg-[#e3f4f1]"}`}>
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
        <div className="rounded-2xl bg-white p-5 ring-1 ring-[#e7ece5] xl:col-span-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#66756b]">Your plan · {planName}</p>
          <p className="mt-1 text-lg font-extrabold">{level >= 2 ? "You’re featured" : "Get seen first"}</p>
          <p className="mt-1 text-sm text-[#56645b]">{latestPlan.data?.status === "pending" ? `${latestPlan.data.plan} requested, awaiting payment.` : latestPlan.data?.ends_at ? `Renews by ${formatDate(latestPlan.data.ends_at.slice(0, 10))}.` : level >= 2 ? "Your badge and featured placement are live." : "Gold and Platinum businesses show first with a plan badge. Or bid for a place in the Top 100."}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link prefetch={false} href="/pricing" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#d9d6cc] px-4 text-sm font-bold hover:border-[#0d9482]"><Crown className="size-4 text-[#b26b00]" /> See plans</Link>
            <Link prefetch={false} href="/dashboard/company/top-100" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#d9d6cc] px-4 text-sm font-bold hover:border-[#0d9482]"><Trophy className="size-4 text-[#EF4300]" /> Top 100 bid</Link>
          </div>
          {company.referral_code && (
            <div className="mt-5 rounded-xl bg-[#fff7f0] p-4 ring-1 ring-[#fbd1bd]">
              <p className="text-sm font-extrabold">Refer a business, get a month free</p>
              <p className="mt-1 text-xs text-[#56645b]">When a business you send pays for its first plan, you both get one extra month. Your code: <strong className="tracking-wider text-ink">{company.referral_code}</strong></p>
              <a target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`I list ${company.name} on Tour Companies in Kenya, where travellers find tour companies and book on WhatsApp. Use my link and we both get a free month: ${siteUrl()}/pricing?ref=${company.referral_code}`)}`} className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25d366] px-3 text-xs font-bold text-white">Share my link on WhatsApp</a>
              <p className="mt-2 break-all text-xs text-muted">{siteUrl()}/pricing?ref={company.referral_code}</p>
            </div>
          )}
        </div>
        <Panel title="Add a listing" icon={Plus}>
          <div className="grid grid-cols-3 gap-1 sm:gap-2.5">
            {([
              ["/dashboard/company/packages/new", "Tour", Package, "bg-[#e3f4f1] text-[#0d9482]"],
              ["/dashboard/company/hotels/new", "Stay", BedDouble, "bg-[#e8f1fe] text-[#2f6fd6]"],
              ["/dashboard/company/vehicles/new", "Car", CarFront, "bg-[#fff4d9] text-[#b26b00]"],
            ] as const).map(([href, l, Icon, tone]) => (
              <Link prefetch={false} key={href} href={href} className="flex flex-col items-center gap-2 rounded-2xl bg-[#f8faf7] p-3 text-center ring-1 ring-[#eef2ec] transition hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_12px_24px_-16px_#0b2a1c59]">
                <span className={`grid size-10 place-items-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
                <span className="text-[14px] font-bold">{l}</span>
              </Link>
            ))}
          </div>
          {!verified && <Link prefetch={false} href="/dashboard/company/verification" className="mt-3 flex items-center gap-2 rounded-xl bg-[#e8f1fe] px-3 py-2.5 text-sm font-bold text-[#1d5fbf]"><BadgeCheck className="size-4" /> Get the Verified blue tick <ArrowRight className="ml-auto size-4" /></Link>}
          {!company.cover_url && <Link prefetch={false} href="/dashboard/company/profile" className="mt-2 flex items-center gap-2 rounded-xl bg-[#f8faf7] px-3 py-2.5 text-sm font-bold text-[#56645b]"><ImageIcon className="size-4" /> Add a cover photo <ArrowRight className="ml-auto size-4" /></Link>}
        </Panel>
      </div>
    </>
  );
}
