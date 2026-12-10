import { requirePerm } from "@/lib/viewer";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/dashboard/shell";
import { ExpertForm } from "@/components/dashboard/admin-forms";
import { deleteRow } from "@/app/actions/admin";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCounties } from "@/lib/queries";
import type { Expert } from "@/lib/types";

export default async function EditRow({ params }: { params: Promise<{ id: string }> }) {
  await requirePerm("content.manage");
  const { id } = await params;
  const { supabase, user } = await getSessionProfile();
  const { data } = await supabase.from("experts").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const counties = await getCounties();
  return (
    <>
      <PageTitle title={data.name}>
        <form action={deleteRow}>
          <input type="hidden" name="table" value="experts" />
          <input type="hidden" name="id" value={data.id} />
          <Button variant="destructive" size="sm"><Trash2 /> Delete</Button>
        </form>
      </PageTitle>
      <ExpertForm e={data as Expert} counties={counties} userId={user!.id} />
    </>
  );
}
