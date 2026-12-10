import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel, StatCard } from "@/components/dashboard/shell";
import { removeSampleData } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export default async function AdminHome() {
  const supabase = await createClient();
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const head = { count: "exact" as const, head: true };
  const [approved, pending, samples, packages, enq30, recent] = await Promise.all([
    supabase.from("companies").select("id", head).eq("status", "approved").eq("is_sample", false),
    supabase.from("companies").select("id", head).eq("status", "pending"),
    supabase.from("companies").select("id", head).eq("is_sample", true),
    supabase.from("packages").select("id", head).eq("status", "published").eq("is_sample", false),
    supabase.from("enquiries").select("id", head).gte("created_at", since),
    supabase.from("companies").select("id, name, created_at, status, category:categories(name), location:locations(name)").eq("is_sample", false).order("created_at", { ascending: false }).limit(8),
  ]);
  return (
    <>
      <PageTitle title="Admin overview" text="Review new companies and keep the directory trustworthy." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Live companies" value={approved.count ?? 0} tone="brand" />
        <StatCard label="Waiting for review" value={pending.count ?? 0} tone="amber" hint="Approve or reject under Companies" />
        <StatCard label="Published packages" value={packages.count ?? 0} tone="blue" />
        <StatCard label="Enquiries (30 days)" value={enq30.count ?? 0} tone="accent" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Panel title="Newest sign-ups" action={<Link href="/admin/companies?status=pending" className="text-sm font-bold text-brand hover:underline">Review queue</Link>}>
          {recent.data?.length ? (
            <ul className="divide-y divide-[#eceef1] text-sm">
              {recent.data.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <strong>{c.name}</strong>
                    <span className="block text-xs text-muted">{(c.category as unknown as { name: string } | null)?.name ?? "—"} · {(c.location as unknown as { name: string } | null)?.name ?? "—"}</span>
                  </span>
                  <span className="text-right text-xs text-muted">{c.status}<br />{formatDate(c.created_at.slice(0, 10))}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No real companies have signed up yet.</p>
          )}
        </Panel>
        <Panel title="Sample data">
          <p className="mb-4 text-sm text-muted">{samples.count ?? 0} sample companies (and their packages) are showing on the site so it doesn’t look empty. Remove them before launch.</p>
          <form action={removeSampleData}>
            <Button variant="destructive" disabled={!samples.count}>Remove all sample listings</Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
