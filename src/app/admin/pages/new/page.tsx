import { requirePerm } from "@/lib/viewer";
import { PageTitle } from "@/components/dashboard/shell";
import { ContentForm } from "@/components/dashboard/content-form";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function NewContent() {
  await requirePerm("content.manage");
  const { user } = await getSessionProfile();
  const cats: string[] = [];
  return (
    <>
      <PageTitle title="New page" />
      <ContentForm kind="page" row={null} userId={user!.id} categories={[...new Set(cats)]} />
    </>
  );
}
