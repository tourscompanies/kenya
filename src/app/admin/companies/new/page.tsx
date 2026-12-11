import { PageTitle } from "@/components/dashboard/shell";
import { CompanyForm } from "@/components/dashboard/company-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCategories, getLocations } from "@/lib/queries";
import { requirePerm } from "@/lib/viewer";

export default async function AdminNewCompany() {
  await requirePerm("companies.manage");
  const { user } = await getSessionProfile();
  const [categories, locations] = await Promise.all([getCategories(), getLocations()]);
  return (
    <>
      <PageTitle title="Add company" text="Added companies go live straight away with no owner. The business can claim the listing later." />
      <CompanyForm c={null} categories={categories} locations={locations} userId={user!.id} defaultEmail="" admin={{}} />
    </>
  );
}
