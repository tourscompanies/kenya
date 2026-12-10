import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import type { NavGroup } from "@/components/dashboard/sidebar";
import { dashboardsFor, getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "My trips", robots: { index: false } };

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v) redirect("/login?next=/dashboard/customer");
  const groups: NavGroup[] = [
    { label: "Overview", items: [{ href: "/dashboard/customer", label: "Dashboard", icon: "gauge", exact: true }] },
    { label: "My trips", items: [
      { href: "/dashboard/customer/enquiries", label: "Enquiries & bookings", icon: "inbox" },
      { href: "/dashboard/customer/saved", label: "Saved", icon: "heart" },
      { href: "/dashboard/customer/reviews", label: "My reviews", icon: "reviews" },
    ] },
    { label: "Account", items: [{ href: "/dashboard/customer/account", label: "Account settings", icon: "user" }] },
  ];
  return (
    <DashboardShell groups={groups} name={v.fullName} email={v.email} roleLabel="Traveller" dashboards={dashboardsFor(v)}>
      {children}
    </DashboardShell>
  );
}
