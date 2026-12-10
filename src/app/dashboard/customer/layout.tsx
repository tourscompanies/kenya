import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TravellerShell } from "@/components/dashboard/traveller-shell";
import { dashboardsFor, getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "My trips", robots: { index: false } };

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v) redirect("/login?next=/dashboard/customer");
  return (
    <TravellerShell name={v.fullName} email={v.email} dashboards={dashboardsFor(v)}>
      {children}
    </TravellerShell>
  );
}
