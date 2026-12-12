import { redirect } from "next/navigation";
import { PageTitle } from "@/components/dashboard/shell";
import { VehicleForm } from "@/components/dashboard/vehicle-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { companyKey } from "@/lib/preview";

export default async function NewPage() {
  const { supabase, user } = await getSessionProfile();
  const { data: company } = await supabase.from("companies").select("id").eq(...(await companyKey(user!.id))).maybeSingle();
  if (!company) redirect("/dashboard/company/profile");
  return (
    <>
      <PageTitle title="Add vehicle" />
      <VehicleForm v={null} locations={await getLocations()} userId={user!.id} />
    </>
  );
}
