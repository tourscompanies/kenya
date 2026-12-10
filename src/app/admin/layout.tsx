import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import type { NavItem } from "@/components/dashboard/sidebar";
import { getSessionProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getSessionProfile();
  if (!user) redirect("/login?next=/admin");
  if (profile?.role !== "admin") redirect("/dashboard");
  const { count } = await supabase.from("companies").select("id", { count: "exact", head: true }).eq("status", "pending");
  const items: NavItem[] = [
    { href: "/admin", label: "Overview", icon: "gauge", exact: true },
    { href: "/admin/companies", label: "Companies", icon: "building", badge: count ?? 0 },
    { href: "/admin/packages", label: "Packages", icon: "package" },
    { href: "/dashboard", label: "My business", icon: "grid", exact: true },
  ];
  return (
    <DashboardShell items={items} section="Administration" name={profile?.full_name ?? "Admin"} email={user.email ?? ""}>
      {children}
    </DashboardShell>
  );
}
