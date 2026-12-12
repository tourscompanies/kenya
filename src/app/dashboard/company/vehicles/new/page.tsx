import { redirect } from "next/navigation";
import { PageTitle } from "@/components/dashboard/shell";
import { VehicleForm } from "@/components/dashboard/vehicle-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { myCompany } from "@/lib/preview";

export default async function NewPage() {
  const { user } = await getSessionProfile();
  const { data: company } = { data: await myCompany() };
  if (!company) redirect("/dashboard/company/profile");
  return (
    <>
      <PageTitle title="Add vehicle" />
      <VehicleForm v={null} locations={await getLocations()} userId={user!.id} />
    </>
  );
}
