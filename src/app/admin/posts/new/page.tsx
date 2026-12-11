import { requirePerm } from "@/lib/viewer";
import { PageTitle } from "@/components/dashboard/shell";
import { ContentForm } from "@/components/dashboard/content-form";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function NewContent() {
  await requirePerm("content.manage");
  const { user, supabase } = await getSessionProfile();
  const cats = ((await supabase.from("posts").select("category").not("category", "is", null)).data ?? []).map((r) => r.category as string);
  return (
    <>
      <PageTitle title="New blog post" />
      <ContentForm kind="post" row={null} userId={user!.id} categories={[...new Set(cats)]} />
    </>
  );
}
