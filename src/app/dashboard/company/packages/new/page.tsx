import { redirect } from "next/navigation";
import { PageTitle } from "@/components/dashboard/shell";
import { PackageForm } from "@/components/dashboard/package-form";
import { getSessionProfile } from "@/lib/supabase/server";
import { getLocations } from "@/lib/queries";
import { myCompany } from "@/lib/preview";

export default async function NewPackage() {
  const { user, supabase } = await getSessionProfile();
  const { data: company } = { data: await myCompany() };
  if (!company) redirect("/dashboard/company/profile");
  return (
    <>
      <PageTitle title="New package" text="You can add departure dates after saving." />
      <PackageForm p={null} locations={await getLocations()} userId={user!.id} companyApproved={company.status === "approved"} company={(await supabase.from("companies").select("name, logo_url, phone, email, whatsapp, website, licence_verified").eq("id", company.id).maybeSingle()).data} />
    </>
  );
}
