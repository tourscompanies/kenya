import { PageTitle } from "@/components/dashboard/shell";
import { PartnerForm } from "@/components/dashboard/admin-forms";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function NewRow() {
  const { user } = await getSessionProfile();
  return (
    <>
      <PageTitle title="Add partner" />
      <PartnerForm p={null} userId={user!.id} />
    </>
  );
}
