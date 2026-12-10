import { requirePerm } from "@/lib/viewer";
import { PageTitle } from "@/components/dashboard/shell";
import { CountyForm } from "@/components/dashboard/admin-forms";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function AdminCounties() {
  await requirePerm("destinations.manage");
  const { supabase, user } = await getSessionProfile();
  const { data } = await supabase.from("counties").select("id, name, image_url, description, featured, sort").order("featured", { ascending: false }).order("sort").order("name");
  return (
    <>
      <PageTitle title="Counties" text="Upload a photo for each county and choose which appear in “Featured counties” on the homepage. Tour counts update automatically." />
      <div className="space-y-3">{(data ?? []).map((c) => <CountyForm key={c.id} c={c} userId={user!.id} />)}</div>
    </>
  );
}
