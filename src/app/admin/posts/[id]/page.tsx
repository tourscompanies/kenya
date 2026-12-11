import { requirePerm } from "@/lib/viewer";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/dashboard/shell";
import { ContentForm, type ContentRow } from "@/components/dashboard/content-form";
import { deleteContent } from "@/app/actions/content";
import { getSessionProfile } from "@/lib/supabase/server";

export default async function EditContent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requirePerm("content.manage");
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const { supabase, user } = await getSessionProfile();
  const { data } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const cats = ((await supabase.from("posts").select("category").not("category", "is", null)).data ?? []).map((r) => r.category as string);
  return (
    <>
      <PageTitle title={data.title}>
        <form action={deleteContent}>
          <input type="hidden" name="table" value="posts" />
          <input type="hidden" name="id" value={data.id} />
          <Button variant="destructive" size="sm"><Trash2 /> Delete</Button>
        </form>
      </PageTitle>
      {saved && <p className="mb-4 rounded-lg bg-brand-mint p-3 text-sm text-brand-deep" role="status">Saved.</p>}
      <ContentForm kind="post" row={data as ContentRow} userId={user!.id} categories={[...new Set(cats)]} />
    </>
  );
}
