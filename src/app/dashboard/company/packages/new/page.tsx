import { redirect } from "next/navigation";
import { PageTitle } from "@/components/dashboard/shell";
import { PackageForm } from "@/components/dashboard/package-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";

export default async function NewPackage() {
  const { supabase, user } = await getSessionProfile();
  const { data: company } = await supabase.from("companies").select("id, status").eq("owner_id", user!.id).maybeSingle();
  if (!company) redirect("/dashboard/company/profile");
  return (
    <>
      <PageTitle title="New package" text="You can add departure dates after saving." />
      <PackageForm p={null} locations={await getLocations()} userId={user!.id} companyApproved={company.status === "approved"} />
    </>
  );
}
