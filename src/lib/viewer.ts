import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient, getAuthUser } from "./supabase/server";

export type Viewer = {
  id: string;
  email: string;
  fullName: string;
  role: "customer" | "company" | "admin";
  adminRole: string | null;
  permissions: Set<string>;
  company: { id: string; name: string; slug: string; status: string } | null;
  /** Set when an admin is previewing another company's dashboard (read-only). */
  previewCompany: { id: string; name: string; slug: string; status: string } | null;
};

/** The signed-in user, their account type, staff permissions and company (if they own one). Cached per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const [supabase, user] = await Promise.all([createClient(), getAuthUser()]);
  if (!user) return null;
  // One database call: profile, own company and staff permissions together.
  const { data: ctx } = await supabase.rpc("viewer_context");
  const c = (ctx ?? {}) as { profile?: { full_name: string | null; role: string; admin_role: string | null } | null; company?: Viewer["company"]; permissions?: string[] };
  const profile = c.profile ?? null;
  const company = c.company ?? null;
  const perms = (c.permissions ?? []).map((permission) => ({ permission }));
  const permissions = new Set<string>(profile?.role === "admin" ? ((perms ?? []) as { permission: string }[]).map((r) => r.permission) : []);
  // Admin preview (cookie only sent to /dashboard/company pages; ignored for anyone without companies.view)
  let previewCompany: Viewer["previewCompany"] = null;
  const previewId = (await cookies()).get("tck_preview_company")?.value;
  if (previewId && /^[0-9a-f-]{36}$/i.test(previewId) && permissions.has("companies.view")) {
    const { data } = await supabase.from("companies").select("id, name, slug, status").eq("id", previewId).maybeSingle();
    previewCompany = data;
  }
  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name ?? "",
    role: (profile?.role ?? "customer") as Viewer["role"],
    adminRole: profile?.admin_role ?? null,
    permissions,
    company,
    previewCompany,
  };
});

/** Dashboards this user may open, for the switcher. */
export function dashboardsFor(v: Viewer) {
  const list: { href: string; label: string }[] = [];
  if (v.role === "admin" && v.permissions.has("dashboard.view")) list.push({ href: "/admin", label: "Super Admin" });
  if (v.role === "company" || v.company || v.permissions.has("companies.view")) list.push({ href: "/dashboard/company", label: "Company" });
  list.push({ href: "/dashboard/customer", label: "Customer" });
  return list;
}

export function homeFor(v: Viewer) {
  if (v.role === "admin" && v.permissions.has("dashboard.view")) return "/admin";
  if (v.role === "company" || v.company) return "/dashboard/company";
  return "/dashboard/customer";
}

/** Server-side gate for admin pages and actions. */
export async function requirePerm(perm: string) {
  const v = await getViewer();
  if (!v) redirect("/login?next=/admin");
  if (!v.permissions.has(perm)) redirect(v.role === "admin" ? "/admin?denied=1" : homeFor(v));
  return v;
}

/** Records a staff action in the audit log. Never throws. */
export async function audit(action: string, entity: string, entityId?: string | null, details: Record<string, unknown> = {}) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("audit_logs").insert({ actor_id: user.id, action, entity, entity_id: entityId ?? null, details });
  } catch {
    // auditing must not break the action itself
  }
}
