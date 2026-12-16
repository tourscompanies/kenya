import { pendingCount } from "@/lib/admin-counts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import type { NavGroup, NavItem } from "@/components/dashboard/sidebar";
import { createClient } from "@/lib/supabase/server";
import { dashboardsFor, getViewer, homeFor } from "@/lib/viewer";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // The sidebar counts run at the same time as the sign-in check (they are protected by RLS, so non-staff just
  // get zeros), which saves a full round trip to the database on every admin page.
  const supabase = await createClient();
  const head = { count: "exact" as const, head: true };
  const [v, [{ count: pending }, { count: bids }, { count: reviews }, { count: claims }, { count: plans }, { count: verifs }, { count: messages }, { count: shopOrders }]] = await Promise.all([getViewer(), Promise.all([
    supabase.from("companies").select("id", head).eq("status", "pending"),
    supabase.from("rank_claims").select("id", head).eq("status", "pending"),
    supabase.from("reviews").select("id", head).eq("status", "pending"),
    pendingCount("listing_claims"),
    pendingCount("memberships"),
    pendingCount("verifications"),
    supabase.from("contact_messages").select("id", head).eq("status", "new"),
    supabase.from("shop_orders").select("id", head).in("status", ["pending", "paid"]),
  ])]);
  if (!v) redirect("/login?next=/admin");
  if (v.role !== "admin" || !v.permissions.has("dashboard.view")) redirect(homeFor(v));
  const can = (p: string) => v.permissions.has(p);
  const g = (label: string, items: (NavItem | false)[]): NavGroup => ({ label, items: items.filter(Boolean) as NavItem[] });
  const groups = [
    g("Overview", [
      { href: "/admin", label: "Dashboard", icon: "gauge", exact: true },
      can("audit.view") && { href: "/admin/audit", label: "Activity logs", icon: "history" },
    ]),
    g("Preview dashboards", [
      can("companies.view") && { href: "/dashboard/company", label: "Company dashboard", icon: "building" },
      { href: "/dashboard/customer", label: "Traveller dashboard", icon: "heart" },
    ]),
    g("Business directory", [
      can("companies.view") && { href: "/admin/companies", label: "All companies", icon: "building", exact: true },
      can("companies.view") && { href: "/admin/companies?status=pending", label: "Pending registrations", icon: "inbox", badge: pending ?? 0 },
      can("companies.manage") && { href: "/admin/claims", label: "Listing claims", icon: "shield", badge: claims ?? 0 },
      can("companies.manage") && { href: "/admin/categories", label: "Categories", icon: "grid" },
      can("companies.verify") && { href: "/admin/verifications", label: "Verified badges", icon: "shield", badge: verifs ?? 0 },
      can("badges.manage") && { href: "/admin/badges", label: "Badges", icon: "award" },
    ]),
    g("Travel marketplace", [
      can("listings.moderate") && { href: "/admin/packages", label: "Packages", icon: "package" },
      can("listings.moderate") && { href: "/admin/hotels", label: "Hotels & lodges", icon: "bed" },
      can("listings.moderate") && { href: "/admin/vehicles", label: "Car hire", icon: "car" },
      can("companies.view") && { href: "/admin/itineraries", label: "Itinerary downloads", icon: "download" },
      can("listings.feature") && { href: "/admin/listings", label: "Featured listings", icon: "star" },
      can("listings.feature") && { href: "/admin/listing-order", label: "Arrange listings", icon: "trophy" },
      can("finance.view") && { href: "/admin/bids", label: "Top 100 bids", icon: "trophy", badge: bids ?? 0 },
      can("finance.view") && { href: "/admin/memberships", label: "Memberships", icon: "star", badge: plans ?? 0 },
      can("finance.view") && { href: "/admin/promotions", label: "Featured departures", icon: "star" },
      can("content.manage") && { href: "/admin/partner-tours", label: "Viator tours", icon: "route" },
    ]),
    g("Destinations", [can("destinations.manage") && { href: "/admin/counties", label: "Counties", icon: "map" }]),
    g("Customers & sales", [
      can("companies.manage") && { href: "/admin/sales", label: "Sales pipeline", icon: "users" },
      can("companies.manage") && { href: "/admin/reports", label: "Leads reports", icon: "mail" },
      can("finance.view") && { href: "/admin/renewals", label: "Plan renewals", icon: "history" },
      can("customers.view") && { href: "/admin/users?role=customer", label: "Customers", icon: "users" },
      can("enquiries.view") && { href: "/admin/enquiries", label: "Enquiries", icon: "inbox" },
      can("enquiries.view") && { href: "/admin/messages", label: "Contact messages", icon: "mail", badge: messages ?? 0 },
      can("reviews.moderate") && { href: "/admin/reviews", label: "Reviews", icon: "reviews", badge: reviews ?? 0 },
    ]),
    g("Website", [
      can("content.manage") && { href: "/admin/pages", label: "Pages", icon: "page" },
      can("content.manage") && { href: "/admin/posts", label: "Blog posts", icon: "news" },
      can("content.manage") && { href: "/admin/exports", label: "CSV exports", icon: "page" },
      can("content.manage") && { href: "/admin/experts", label: "Experts", icon: "users" },
      can("content.manage") && { href: "/admin/partners", label: "Partners", icon: "partners" },
      can("marketing.manage") && { href: "/admin/newsletter", label: "Newsletter", icon: "mail" },
    ]),
    g("Shop", [
      can("content.manage") && { href: "/admin/shop", label: "Products", icon: "shop", exact: true },
      can("content.manage") && { href: "/admin/shop/categories", label: "Shop categories", icon: "grid" },
      can("finance.view") && { href: "/admin/shop/orders", label: "Shop orders", icon: "cart", badge: shopOrders ?? 0 },
    ]),
    g("System", [
      can("users.manage") && { href: "/admin/users", label: "All users", icon: "user", exact: true },
      can("staff.manage") && { href: "/admin/staff", label: "Staff & roles", icon: "shield" },
      can("settings.manage") && { href: "/admin/emails", label: "Emails", icon: "mail" },
    ]),
  ].filter((x) => x.items.length);
  const roleName = v.adminRole?.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) ?? "Staff";
  return (
    <DashboardShell groups={groups} name={v.fullName || "Admin"} email={v.email} roleLabel={roleName} dashboards={dashboardsFor(v)} searchAction="/admin/search">
      {children}
    </DashboardShell>
  );
}
