import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Pagination } from "@/components/dashboard/pagination";
import { Badge } from "@/components/ui/badge";
import { bulkUserRole, setUserRole } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";
import { cn, formatDate } from "@/lib/utils";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";

const PER = 30;

export default async function Users({ searchParams }: { searchParams: Promise<{ role?: string; q?: string; page?: string }> }) {
  const v = await getViewer();
  if (!v) redirect("/login?next=/admin/users");
  const canAll = v.permissions.has("users.manage");
  if (!canAll && !v.permissions.has("customers.view")) redirect("/admin?denied=1");
  const sp = await searchParams;
  const role = canAll ? sp.role : "customer";
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  let q = supabase.from("profiles").select("id, full_name, email, phone, role, admin_role, created_at, last_seen_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  if (role && ["customer", "company", "admin"].includes(role)) q = q.eq("role", role);
  if (sp.q) {
    const t = sp.q.replace(/[%_,()*]/g, " ").trim().slice(0, 80);
    if (t) q = q.or(`full_name.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%`);
  }
  const [{ data, count }, roles] = await Promise.all([q, supabase.from("admin_roles").select("slug, name").order("sort")]);
  const canStaff = v.permissions.has("staff.manage");
  const tabs = canAll ? [["", "All"], ["customer", "Customers"], ["company", "Company owners"], ["admin", "Staff"]] : [];
  return (
    <>
      <PageTitle title={role === "customer" && !canAll ? "Customers" : "Users"} text="Accounts registered on the site. Only a super administrator can change account types or staff roles." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tabs.map(([val, l]) => <Link key={val} href={val ? `?role=${val}` : "?"} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-bold", (role ?? "") === val ? "bg-brand text-white" : "bg-white text-muted")}>{l}</Link>)}
        <Form action="/admin/users" prefetch={false} className="ml-auto flex gap-2">
          {role && <input type="hidden" name="role" value={role} />}
          <input name="q" defaultValue={sp.q} placeholder="Name, email or phone" className="h-9 rounded-lg border border-line bg-white px-3 text-sm" aria-label="Search users" />
        </Form>
      </div>
      <Bulk run={bulkUserRole} ops={canStaff ? [{ op: "role", label: "Set account type", options: [["customer", "Customer"], ["company", "Company owner"]], confirm: "Change {n} accounts? Staff accounts and your own are skipped." }] : []}>
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#8592a3]">{canStaff && <th className="w-8 pb-3"><SelectAll /></th>}<th className="pb-3">Name</th><th className="pb-3">Contact</th><th className="pb-3">Account</th><th className="pb-3">Joined</th><th className="pb-3">Last seen</th>{canStaff && <th className="pb-3 text-right">Change role</th>}</tr></thead>
            <tbody>
              {(data ?? []).map((u) => (
                <tr key={u.id} className="border-t border-[#eceef1] align-top">
                  {canStaff && <td className="py-3.5">{u.role !== "admin" && u.id !== v.id && <RowCheck id={u.id} label={u.email ?? u.full_name ?? "user"} />}</td>}
                  <td className="py-3 font-semibold">{u.full_name || "—"}{u.id === v.id && <span className="ml-1 text-xs text-muted">(you)</span>}</td>
                  <td className="py-3 text-xs">{u.email}<br />{u.phone}</td>
                  <td className="py-3">
                    <Badge variant={u.role === "admin" ? "solid" : u.role === "company" ? "default" : "muted"}>{u.role}</Badge>
                    {u.admin_role && <span className="block pt-1 text-xs text-muted">{roles.data?.find((r) => r.slug === u.admin_role)?.name}</span>}
                  </td>
                  <td className="py-3 text-xs">{formatDate(u.created_at.slice(0, 10))}</td>
                  <td className="py-3 text-xs">{u.last_seen_at ? formatDate(u.last_seen_at.slice(0, 10)) : "—"}</td>
                  {canStaff && (
                    <td className="py-3">
                      {u.id !== v.id && (
                        <form action={setUserRole} className="flex justify-end gap-1.5">
                          <input type="hidden" name="id" value={u.id} />
                          <select name="role" defaultValue={u.role} className="h-8 rounded-md border border-line px-1.5 text-xs" aria-label="Account type">
                            <option value="customer">Customer</option><option value="company">Company</option><option value="admin">Staff</option>
                          </select>
                          <select name="adminRole" defaultValue={u.admin_role ?? "read_only"} className="h-8 rounded-md border border-line px-1.5 text-xs" aria-label="Staff role">
                            {roles.data?.map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
                          </select>
                          <button className="h-8 rounded-md bg-brand px-2.5 text-xs font-bold text-white">Save</button>
                        </form>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {!data?.length && <p className="py-8 text-center text-sm text-muted">No accounts match.</p>}
        </div>
        {canStaff && <p className="mt-3 text-xs text-muted">The staff role only applies when the account type is Staff.</p>}
      </Panel>
      </Bulk>
      <Pagination total={count ?? 0} page={page} perPage={PER} basePath="/admin/users" params={{ role, q: sp.q }} />
    </>
  );
}
