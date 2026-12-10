import { Fragment } from "react";
import { Check, Lock } from "lucide-react";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { setRolePermission } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";

export default async function Staff() {
  await requirePerm("staff.manage");
  const supabase = await createClient();
  const [roles, perms, grants, staff] = await Promise.all([
    supabase.from("admin_roles").select("slug, name, description").order("sort"),
    supabase.from("permissions").select("slug, name, grp").order("grp").order("slug"),
    supabase.from("admin_role_permissions").select("role_slug, permission_slug"),
    supabase.from("profiles").select("id, full_name, email, admin_role").eq("role", "admin").order("full_name"),
  ]);
  const has = (r: string, p: string) => r === "super_admin" || !!grants.data?.some((g) => g.role_slug === r && g.permission_slug === p);
  const groups = [...new Set(perms.data?.map((p) => p.grp))];
  return (
    <>
      <PageTitle title="Staff & roles" text="Who works on the platform and what each staff role can do. Add a person by changing their account to Staff on the Users page." />
      <Panel title="Staff members">
        <ul className="divide-y divide-[#eceef1] text-sm">
          {staff.data?.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-2.5"><span><strong>{s.full_name || s.email}</strong> <span className="text-xs text-muted">{s.email}</span></span><span className="text-xs font-semibold text-brand">{roles.data?.find((r) => r.slug === s.admin_role)?.name ?? "—"}</span></li>
          ))}
        </ul>
      </Panel>
      <div className="mt-6">
        <Panel title="Permissions by role">
          <p className="mb-4 text-xs text-muted">Click a cell to grant or remove a permission. Super administrators always have every permission. Changes apply on the staff member’s next page load.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-xs">
              <thead>
                <tr>
                  <th className="sticky left-0 bg-white pb-3 text-left text-[11px] uppercase tracking-wider text-[#8592a3]">Permission</th>
                  {roles.data?.map((r) => <th key={r.slug} className="px-1 pb-3 text-center font-bold" title={r.description ?? ""}>{r.name.replace(" administrator", "").replace(" manager", " mgr")}</th>)}
                </tr>
              </thead>
              <tbody>
                {groups.map((grp) => (
                  <Fragment key={grp}>
                    <tr><td colSpan={(roles.data?.length ?? 0) + 1} className="bg-[#fafbfc] px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8592a3]">{grp}</td></tr>
                    {perms.data?.filter((p) => p.grp === grp).map((p) => (
                      <tr key={p.slug} className="border-t border-[#eceef1]">
                        <td className="sticky left-0 bg-white py-1.5 pr-3">{p.name}</td>
                        {roles.data?.map((r) => (
                          <td key={r.slug} className="text-center">
                            {r.slug === "super_admin" ? (
                              <Lock className="mx-auto size-3.5 text-[#a1acb8]" aria-label="Always on" />
                            ) : (
                              <form action={setRolePermission}>
                                <input type="hidden" name="role" value={r.slug} /><input type="hidden" name="perm" value={p.slug} /><input type="hidden" name="on" value={has(r.slug, p.slug) ? "0" : "1"} />
                                <button aria-label={`${has(r.slug, p.slug) ? "Remove" : "Grant"} ${p.name} for ${r.name}`} className={`mx-auto grid size-6 place-items-center rounded ${has(r.slug, p.slug) ? "bg-brand text-white" : "border border-line hover:border-brand"}`}>
                                  {has(r.slug, p.slug) && <Check className="size-3.5" />}
                                </button>
                              </form>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
