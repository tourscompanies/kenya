import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";

export default async function AdminSearch({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const v = await requirePerm("dashboard.view");
  const raw = (await searchParams).q ?? "";
  const t = raw.replace(/[%_,()*]/g, " ").trim().slice(0, 80);
  const supabase = await createClient();
  const can = (p: string) => v.permissions.has(p);
  const none = Promise.resolve({ data: [] as never[] });
  const [cos, pkgs, users, enq] = t
    ? await Promise.all([
        can("companies.view") ? supabase.from("companies").select("id, name, status, slug").or(`name.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%`).limit(10) : none,
        can("listings.moderate") ? supabase.from("packages").select("id, title, status, slug").ilike("title", `%${t}%`).limit(10) : none,
        can("customers.view") || can("users.manage") ? supabase.from("profiles").select("id, full_name, email, role").or(`full_name.ilike.%${t}%,email.ilike.%${t}%`).limit(10) : none,
        can("enquiries.view") ? supabase.from("enquiries").select("id, name, email, created_at").or(`name.ilike.%${t}%,email.ilike.%${t}%`).limit(10) : none,
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
  const total = (cos.data?.length ?? 0) + (pkgs.data?.length ?? 0) + (users.data?.length ?? 0) + (enq.data?.length ?? 0);
  return (
    <>
      <PageTitle title="Search" text={t ? `${total} results for “${t}”` : "Search companies, packages, users and enquiries from the bar at the top."} />
      <div className="grid gap-6 lg:grid-cols-2">
        {!!cos.data?.length && <Panel title="Companies"><ul className="space-y-2 text-sm">{cos.data.map((c: { id: string; name: string; status: string }) => <li key={c.id}><Link prefetch={false} href={`/admin/companies?q=${encodeURIComponent(c.name)}`} className="font-semibold hover:text-brand">{c.name}</Link> <span className="text-xs text-muted">{c.status}</span></li>)}</ul></Panel>}
        {!!pkgs.data?.length && <Panel title="Packages"><ul className="space-y-2 text-sm">{pkgs.data.map((p: { id: string; title: string; status: string; slug: string }) => <li key={p.id}><Link prefetch={false} href={`/admin/packages?q=${encodeURIComponent(p.title)}`} className="font-semibold hover:text-brand">{p.title}</Link> <span className="text-xs text-muted">{p.status}</span></li>)}</ul></Panel>}
        {!!users.data?.length && <Panel title="Users"><ul className="space-y-2 text-sm">{users.data.map((u: { id: string; full_name: string | null; email: string | null; role: string }) => <li key={u.id}><Link prefetch={false} href={`/admin/users?q=${encodeURIComponent(u.email ?? "")}`} className="font-semibold hover:text-brand">{u.full_name || u.email}</Link> <span className="text-xs text-muted">{u.role}</span></li>)}</ul></Panel>}
        {!!enq.data?.length && <Panel title="Enquiries"><ul className="space-y-2 text-sm">{enq.data.map((e: { id: string; name: string; email: string }) => <li key={e.id}><Link prefetch={false} href="/admin/enquiries" className="font-semibold hover:text-brand">{e.name}</Link> <span className="text-xs text-muted">{e.email}</span></li>)}</ul></Panel>}
      </div>
      {t && !total && <p className="py-10 text-center text-sm text-muted">Nothing matches “{t}”.</p>}
    </>
  );
}
