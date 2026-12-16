import { CompanyNav } from "@/components/dashboard/company-nav";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import type { NavGroup } from "@/components/dashboard/sidebar";
import { newEnquiryCount } from "@/lib/company-enquiries";
import { dashboardsFor, getViewer } from "@/lib/viewer";
import { PreviewBanner } from "@/components/dashboard/preview-banner";

export const metadata: Metadata = { title: "Company dashboard", robots: { index: false } };

export default async function CompanyLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v) redirect("/login?next=/dashboard/company");
  if (v.role === "customer" && !v.company) redirect("/dashboard/customer");
  const company = v.previewCompany ?? v.company;
  const isStaff = v.permissions.has("companies.view");
  const { count } = company ? await newEnquiryCount(company.id) : { count: 0 };
  const groups: NavGroup[] = [
    { label: "Overview", items: [
      { href: "/dashboard/company", label: "Dashboard", icon: "gauge", exact: true },
      { href: "/dashboard/company/analytics", label: "Business analytics", icon: "chart" },
    ] },
    { label: "My business", items: [{ href: "/dashboard/company/profile", label: "Company profile", icon: "building" }] },
    { label: "Listings", items: [
      { href: "/dashboard/company/packages", label: "Packages & dates", icon: "package" },
      { href: "/dashboard/company/hotels", label: "Hotels & lodges", icon: "bed" },
      { href: "/dashboard/company/vehicles", label: "Car hire", icon: "car" },
    ] },
    { label: "Leads", items: [{ href: "/dashboard/company/enquiries", label: "Enquiries & bookings", icon: "inbox", badge: count ?? 0 }, { href: "/dashboard/company/reviews", label: "Reviews", icon: "reviews" }] },
    { label: "Promotions", items: [{ href: "/dashboard/company/top-100", label: "Top 100 bids", icon: "trophy" }, { href: "/dashboard/company/verification", label: "Verified badge", icon: "shield" }, { href: "/pricing", label: "Plans & featured", icon: "star" }] },
    { label: "Account", items: [{ href: "/dashboard/company/account", label: "Account settings", icon: "user" }] },
  ];
  return (
    <DashboardShell groups={groups} name={v.fullName} email={v.email} roleLabel={v.previewCompany ? `Preview · ${v.previewCompany.name}` : `Company · ${v.company?.name ?? "no profile yet"}`} dashboards={dashboardsFor(v)}>
      {isStaff && (v.previewCompany || !v.company) && <PreviewBanner company={v.previewCompany} />}
      <div className="min-w-0 pb-[calc(74px+env(safe-area-inset-bottom))] [overflow-wrap:anywhere] lg:pb-0">
        {children}
      </div>
      <CompanyNav unread={count ?? 0} />
    </DashboardShell>
  );
}
