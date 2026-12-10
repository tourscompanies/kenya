import { requirePerm } from "@/lib/viewer";
import { PageTitle } from "@/components/dashboard/shell";
import { PartnerForm } from "@/components/dashboard/admin-forms";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function NewRow() {
  await requirePerm("content.manage");
  const { user } = await getSessionProfile();
  return (
    <>
      <PageTitle title="Add partner" />
      <PartnerForm p={null} userId={user!.id} />
    </>
  );
}
