import { PageTitle } from "@/components/dashboard/shell";
import { HotelForm } from "@/components/dashboard/hotel-form";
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
      <PageTitle title="Add property" text="Choose the company it belongs to, then fill in the details." />
      <HotelForm h={null} locations={locations} userId={user!.id} admin={{ companies, companyId: company ?? null }} />
    </>
  );
}
