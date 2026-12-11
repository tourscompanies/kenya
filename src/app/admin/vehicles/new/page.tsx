import { PageTitle } from "@/components/dashboard/shell";
import { VehicleForm } from "@/components/dashboard/vehicle-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { adminCompanyOptions } from "@/lib/admin-lookups";
import { requirePerm } from "@/lib/viewer";

export default async function AdminNew({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  await requirePerm("listings.moderate");
  const { company } = await searchParams;
  const { user } = await getSessionProfile();
  const [locations, companies] = await Promise.all([getLocations(), adminCompanyOptions()]);
  return (
    <>
      <PageTitle title="Add vehicle" text="Choose the company it belongs to, then fill in the details." />
      <VehicleForm v={null} locations={locations} userId={user!.id} admin={{ companies, companyId: company ?? null }} />
    </>
  );
}
