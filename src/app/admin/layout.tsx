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
  const head = { count: "exact" as const, head: true };
  const [{ count }, { count: bids }, { count: reviews }] = await Promise.all([
    supabase.from("companies").select("id", head).eq("status", "pending"),
    supabase.from("rank_claims").select("id", head).eq("status", "pending"),
    supabase.from("reviews").select("id", head).eq("status", "pending"),
  ]);
  const items: NavItem[] = [
    { href: "/admin", label: "Overview", icon: "gauge", exact: true },
    { href: "/admin/companies", label: "Companies", icon: "building", badge: count ?? 0 },
    { href: "/admin/packages", label: "Packages", icon: "package" },
    { href: "/admin/listings", label: "Featured listings", icon: "calendar" },
    { href: "/admin/bids", label: "Top 100 bids", icon: "trophy", badge: bids ?? 0 },
    { href: "/admin/reviews", label: "Reviews", icon: "reviews", badge: reviews ?? 0 },
    { href: "/admin/experts", label: "Experts", icon: "users" },
    { href: "/admin/partners", label: "Partners", icon: "partners" },
    { href: "/admin/counties", label: "Counties", icon: "map" },
    { href: "/dashboard", label: "My business", icon: "grid", exact: true },
  ];
  return (
    <DashboardShell items={items} section="Administration" name={profile?.full_name ?? "Admin"} email={user.email ?? ""}>
      {children}
    </DashboardShell>
  );
}
