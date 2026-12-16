import Form from "next/form";
import Link from "next/link";
import { Download, Plus, Upload } from "@/lib/icons";
import { PageTitle } from "@/components/dashboard/shell";
import { Pagination } from "@/components/dashboard/pagination";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { cn } from "@/lib/utils";
import { CompaniesTable, type CompanyRow } from "./companies-table";
import { companyQuery, type CompanyFilters } from "./query";

const PER_PAGE = 25;

export default async function AdminCompanies({ searchParams }: { searchParams: Promise<CompanyFilters & { page?: string }> }) {
  const v = await requirePerm("companies.view");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  const [{ data, count }, cats, counties, allBadges] = await Promise.all([
    companyQuery(supabase, sp).then(({ query }) => query.range((page - 1) * PER_PAGE, page * PER_PAGE - 1)),
    supabase.from("categories").select("id, slug, name").order("sort"),
    supabase.from("counties").select("slug, name").order("name"),
    supabase.from("badges").select("id, name").order("sort"),
  ]);
  const ids = (data ?? []).map((c) => c.id);
  const [levels, awarded] = ids.length
    ? await Promise.all([
        supabase.rpc("listing_badges", { ids }),
        supabase.from("company_badges").select("company_id, badge:badges(name, color)").in("company_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const plan = new Map(((levels.data ?? []) as { company_id: string; verified: boolean; plan_level: number }[]).map((r) => [r.company_id, r]));
  const badgeMap = new Map<string, { name: string; color: string }[]>();
  for (const r of (awarded.data ?? []) as unknown as { company_id: string; badge: { name: string; color: string } | null }[]) if (r.badge) badgeMap.set(r.company_id, [...(badgeMap.get(r.company_id) ?? []), r.badge]);
  const rows: CompanyRow[] = (data ?? []).map((c) => ({
    ...c,
    category: (c.category_ids ?? []).map((id) => cats.data?.find((cat) => cat.id === id)?.name).filter(Boolean).join(", ") || c.category?.name || null,
    location: (c.location)?.name ?? null,
    packages: (c.packages)[0]?.count ?? 0,
    owner: (c.owner)?.email ?? null,
    plan: plan.get(c.id)?.plan_level ?? 0,
    verified: plan.get(c.id)?.verified ?? false,
    badges: badgeMap.get(c.id) ?? [],
  }));
  const tabs = [["", "All"], ["pending", "Waiting for review"], ["approved", "Live"], ["rejected", "Rejected"]];
  const keep = { status: sp.status, q: sp.q, category: sp.category, county: sp.county, flag: sp.flag, sort: sp.sort };
  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, val] of Object.entries({ ...keep, ...patch })) if (val) p.set(k, val);
    return p.size ? `?${p}` : "?";
  };
  const sel = "h-9 rounded-lg border border-line bg-white px-2.5 text-sm";
  return (
    <>
      <PageTitle title="Companies" text="Approve new profiles, check licences with the Tourism Regulatory Authority, and feature trusted operators.">
        {v.permissions.has("companies.manage") && <Link prefetch={false} href="/admin/companies/new" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-bold text-white"><Plus className="size-4" /> Add company</Link>}
        {v.permissions.has("companies.manage") && <Link prefetch={false} href="/admin/companies/import" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-bold hover:border-brand"><Upload className="size-4" /> Import CSV</Link>}
        <a href={`/admin/companies/export${qs({})}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-bold hover:border-brand"><Download className="size-4" /> Export CSV</a>
      </PageTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        {tabs.map(([val, l]) => (
          <Link prefetch={false} key={val} href={qs({ status: val || undefined })} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", (sp.status ?? "") === val ? "bg-brand text-white" : "bg-white text-muted hover:text-ink")}>{l}</Link>
        ))}
      </div>
      <Form action="/admin/companies" prefetch={false} className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 shadow-[0_2px_6px_#22303e0d]">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q} placeholder="Name, email or phone" className={sel + " w-56"} aria-label="Search" />
        <select name="category" defaultValue={sp.category ?? ""} className={sel} aria-label="Category">
          <option value="">All categories</option>
          {cats.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select name="county" defaultValue={sp.county ?? ""} className={sel} aria-label="County">
          <option value="">All counties</option>
          {counties.data?.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select name="flag" defaultValue={sp.flag ?? ""} className={sel} aria-label="Flags">
          <option value="">Any</option>
          <option value="featured">Featured</option>
          <option value="verified">Licence checked</option>
          <option value="unverified">Licence not checked</option>
          <option value="unclaimed">Unclaimed (no owner)</option>
          <option value="sample">Sample data</option>
        </select>
        <select name="sort" defaultValue={sp.sort ?? ""} className={sel} aria-label="Sort">
          <option value="">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A–Z</option>
        </select>
        <button className="h-9 rounded-lg bg-brand px-4 text-sm font-bold text-white">Filter</button>
        {(sp.q || sp.category || sp.county || sp.flag || sp.sort) && <Link prefetch={false} href={qs({ q: undefined, category: undefined, county: undefined, flag: undefined, sort: undefined })} className="text-sm font-semibold text-muted underline">Clear</Link>}
      </Form>
      <CompaniesTable rows={rows} perms={[...v.permissions]} lists={{
        badges: (allBadges.data ?? []).map((b) => [b.id, b.name] as [string, string]),
        categories: (cats.data ?? []).map((c) => [String(c.id), c.name] as [string, string]),
        boards: [["overall", "Overall Top 100"], ...(cats.data ?? []).map((c) => [`category:${c.slug}`, `${c.name} board`] as [string, string]), ...(counties.data ?? []).map((c) => [`county:${c.slug}`, `${c.name} County board`] as [string, string])],
      }} />
      <Pagination total={count ?? 0} page={page} perPage={PER_PAGE} basePath="/admin/companies" params={keep} />
    </>
  );
}
