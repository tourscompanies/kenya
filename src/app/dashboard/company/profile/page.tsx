import { PageTitle } from "@/components/dashboard/shell";
import { CompanyForm } from "@/components/dashboard/company-form";
import { Badge } from "@/components/ui/badge";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCategories, getLocations } from "@/lib/queries";
import { companyKey } from "@/lib/preview";

export default async function CompanyPage() {
  const { supabase, user } = await getSessionProfile();
  const [{ data: c }, categories, locations] = await Promise.all([
    supabase.from("companies").select("*").eq(...(await companyKey(user!.id))).maybeSingle(),
    getCategories(),
    getLocations(),
  ]);
  let lat: number | null = null, lng: number | null = null;
  if (c?.geom) {
    const { data } = await supabase.rpc("company_coords", { cid: c.id });
    lat = data?.[0]?.lat ?? null;
    lng = data?.[0]?.lng ?? null;
  }
  return (
    <>
      <PageTitle title={c ? "Company profile" : "Create your company profile"} text={c ? "This is what travellers see on your public profile." : "Fill this in once. Our team reviews new profiles before they go live."}>
        {c && <Badge variant={c.status === "approved" ? "default" : c.status === "pending" ? "warning" : "sample"} className="px-3 py-1 text-xs">{c.status === "approved" ? "Live" : c.status === "pending" ? "Waiting for review" : "Changes needed"}</Badge>}
      </PageTitle>
      <CompanyForm c={c ? { ...c, lat, lng } : null} categories={categories} locations={locations} userId={user!.id} defaultEmail={user!.email ?? ""} />
    </>
  );
}
