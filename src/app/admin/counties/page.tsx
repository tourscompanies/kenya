import { requirePerm } from "@/lib/viewer";
import { PageTitle } from "@/components/dashboard/shell";
import { CountyForm } from "@/components/dashboard/admin-forms";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function AdminCounties() {
  await requirePerm("destinations.manage");
  const { supabase, user } = await getSessionProfile();
  const { data } = await supabase.from("counties").select("id, name, image_url, description, featured, sort").order("featured", { ascending: false }).order("sort").order("name");
  return (
    <>
      <PageTitle title="Counties" text="Upload a photo for each county and choose which appear in “Featured counties” on the homepage. Tour counts update automatically." />
      <Bulk table="counties" ops={[{ op: "set:featured:true", label: "Feature on homepage" }, { op: "set:featured:false", label: "Unfeature" }]}>
        <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all counties</p>
        <div className="space-y-3">
          {(data ?? []).map((c) => (
            <div key={c.id} className="flex items-start gap-3">
              <span className="pt-6"><RowCheck id={String(c.id)} label={c.name} /></span>
              <div className="min-w-0 flex-1"><CountyForm c={c} userId={user!.id} /></div>
            </div>
          ))}
        </div>
      </Bulk>
    </>
  );
}
