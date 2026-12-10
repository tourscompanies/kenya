import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import type { NavItem } from "@/components/dashboard/sidebar";
import { getSessionProfile } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, profile } = await getSessionProfile();
  if (!user) redirect("/login?next=/dashboard");
  const { data: company } = await supabase.from("companies").select("id").eq("owner_id", user.id).maybeSingle();
  const { count } = company
    ? await supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("company_id", company.id).eq("status", "new")
    : { count: 0 };
  const items: NavItem[] = [
    { href: "/dashboard", label: "Overview", icon: "gauge", exact: true },
    { href: "/dashboard/company", label: "Company profile", icon: "building" },
    { href: "/dashboard/packages", label: "Packages & dates", icon: "package" },
    { href: "/dashboard/hotels", label: "Hotels & lodges", icon: "bed" },
    { href: "/dashboard/vehicles", label: "Car hire", icon: "car" },
    { href: "/dashboard/enquiries", label: "Enquiries", icon: "inbox", badge: count ?? 0 },
    { href: "/dashboard/top-100", label: "Top 100 bids", icon: "trophy" },
    { href: "/dashboard/account", label: "Account", icon: "user" },
  ];
  if (profile?.role === "admin") items.push({ href: "/admin", label: "Admin", icon: "shield" });
  return (
    <DashboardShell items={items} section="Business" name={profile?.full_name ?? ""} email={user.email ?? ""}>
      {children}
    </DashboardShell>
  );
}
