import Link from "next/link";
import { ArrowRight, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel, StatCard } from "@/components/dashboard/shell";
import { getSessionProfile } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";

const statusText = { pending: "Waiting for review", approved: "Live on the site", rejected: "Changes needed" } as const;

export default async function DashboardHome() {
  const { supabase, user, profile } = await getSessionProfile();
  const { data: company } = await supabase.from("companies").select("id, name, slug, status").eq("owner_id", user!.id).maybeSingle();
  const first = profile?.full_name?.split(" ")[0];

  if (!company)
    return (
      <>
        <PageTitle title={`Welcome${first ? `, ${first}` : ""}`} text="Let’s get your company listed." />
        <div className="rounded-xl bg-white p-8 shadow-[0_2px_6px_#22303e0d]">
          <h2 className="text-xl font-extrabold">Step 1: create your company profile</h2>
          <p className="mb-5 mt-1 max-w-xl text-sm text-muted">Add your company details, services and contact email. Once our team approves it, your profile and packages appear on the site.</p>
          <Button asChild><Link href="/dashboard/company/profile">Create company profile <ArrowRight /></Link></Button>
        </div>
      </>
    );

  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
  const [pk, enq, newEnq, deps, stats, planLevel, latestPlan] = await Promise.all([
    supabase.from("packages").select("id, status").eq("company_id", company.id),
    supabase.from("enquiries").select("id, name, email, status, created_at, travellers, package:packages(title)").eq("company_id", company.id).order("created_at", { ascending: false }).limit(6),
    supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("company_id", company.id).eq("status", "new"),
    supabase.from("departures").select("id, packages!inner(company_id)", { count: "exact", head: true }).eq("packages.company_id", company.id).gte("start_date", today),
    supabase.rpc("company_stats", { cid: company.id, from_day: monthAgo, to_day: today }),
    supabase.rpc("plan_level", { cid: company.id }),
    supabase.from("memberships").select("plan, status, ends_at").eq("company_id", company.id).in("status", ["pending", "active"]).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const planName = PLAN_LEVEL_NAMES[Number(planLevel.data ?? 0)] ?? "Free";
  const ev = (stats.data ?? []) as { event: string; n: number }[];
  const views30 = ev.filter((x) => x.event.endsWith("_view")).reduce((s, x) => s + Number(x.n), 0);
  const clicks30 = ev.filter((x) => x.event.endsWith("_click")).reduce((s, x) => s + Number(x.n), 0);
  const published = (pk.data ?? []).filter((p) => p.status === "published").length;
  const label = statusText[company.status as keyof typeof statusText];

  return (
    <>
      <PageTitle title={`Welcome back${first ? `, ${first}` : ""}`} text={company.name}>
        {company.status === "approved" && <Button asChild variant="outline" size="sm"><Link href={`/companies/${company.slug}`} target="_blank">View public profile ↗</Link></Button>}
      </PageTitle>
      {company.status !== "approved" && (
        <div className="mb-6 flex gap-3 rounded-xl border border-[#f3dcaa] bg-[#fff8ea] p-4 text-sm">
          <CircleAlert className="size-5 shrink-0 text-[#b26b00]" />
          <p>{company.status === "pending" ? "Your profile is waiting for review. You can add packages and dates now; they’ll go live when your company is approved." : "Your profile needs changes before it can go live. Update it and save to send it for review again."}</p>
        </div>
      )}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Listing" value={label} tone={company.status === "approved" ? "brand" : "amber"} />
        <StatCard label="Packages" value={published} hint={`${(pk.data ?? []).length - published} drafts`} tone="blue" />
        <StatCard label="New enquiries" value={newEnq.count ?? 0} tone="accent" />
        <StatCard label="Upcoming departures" value={deps.count ?? 0} tone="brand" />
        <StatCard label="Your plan" value={planName} tone="amber" href="/pricing" hint={latestPlan.data?.status === "pending" ? `${latestPlan.data.plan} requested · awaiting payment` : latestPlan.data?.ends_at ? `Renews by ${formatDate(latestPlan.data.ends_at.slice(0, 10))}` : planName === "Free" ? "Upgrade to get featured" : "Lifetime"} />
        <StatCard label="Views, last 30 days" value={views30} tone="blue" href="/dashboard/company/analytics" hint="Profile and listing pages" />
        <StatCard label="Contact clicks, last 30 days" value={clicks30} tone="accent" href="/dashboard/company/analytics" hint="WhatsApp, phone, website, email" />
      </div>
      <Panel title="Latest enquiries" action={<Link href="/dashboard/company/enquiries" className="text-sm font-bold text-brand hover:underline">View all</Link>}>
        {enq.data?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="pb-3">Traveller</th><th className="pb-3">Package</th><th className="pb-3">Received</th><th className="pb-3">Status</th></tr></thead>
              <tbody>
                {enq.data.map((e) => (
                  <tr key={e.id} className="border-t border-[#eceef1]">
                    <td className="py-3"><strong>{e.name}</strong><br /><span className="text-xs text-muted">{e.email}</span></td>
                    <td className="py-3">{(e.package as unknown as { title: string } | null)?.title ?? "General enquiry"}</td>
                    <td className="py-3">{formatDate(e.created_at.slice(0, 10))}</td>
                    <td className="py-3"><Badge variant={e.status === "new" ? "sample" : e.status === "replied" ? "default" : "muted"}>{e.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-muted">No enquiries yet. They’ll appear here, and in your inbox, when travellers contact you.</p>
        )}
      </Panel>
    </>
  );
}
