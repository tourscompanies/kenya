import { requirePerm } from "@/lib/viewer";
import { PageTitle } from "@/components/dashboard/shell";
import { ExpertForm } from "@/components/dashboard/admin-forms";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCounties } from "@/lib/queries";

export default async function NewRow() {
  await requirePerm("content.manage");
  const { user } = await getSessionProfile();
  const counties = await getCounties();
  return (
    <>
      <PageTitle title="Add expert" />
      <ExpertForm e={null} counties={counties} userId={user!.id} />
    </>
  );
}
