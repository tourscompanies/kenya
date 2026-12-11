import { requirePerm } from "@/lib/viewer";
import { createClient } from "@/lib/supabase/server";
import { ContentList } from "@/components/dashboard/content-list";

export default async function AdminList({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePerm("content.manage");
  const { status } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("pages").select("id, slug, title, status, updated_at, cover_url, show_in_footer").order("updated_at", { ascending: false }).limit(300);
  if (status === "published" || status === "draft") q = q.eq("status", status);
  const { data } = await q;
  return <ContentList kind="page" rows={data ?? []} filter={status} />;
}
