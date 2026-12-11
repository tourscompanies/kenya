import { PageTitle } from "@/components/dashboard/shell";
import { PackageForm } from "@/components/dashboard/package-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { adminCompanyOptions } from "@/lib/admin-lookups";
import { requirePerm } from "@/lib/viewer";

export default async function AdminNewPackage({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  await requirePerm("listings.moderate");
  const { company } = await searchParams;
  const { user } = await getSessionProfile();
  const [locations, companies] = await Promise.all([getLocations(), adminCompanyOptions()]);
  return (
    <>
      <PageTitle title="Add package" text="Choose the company that runs this trip, then fill in the details." />
      <PackageForm p={null} locations={locations} userId={user!.id} companyApproved admin={{ companies, companyId: company ?? null }} />
    </>
  );
}
