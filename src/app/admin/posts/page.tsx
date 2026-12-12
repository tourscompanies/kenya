import { redirect } from "next/navigation";
import { Pagination } from "@/components/dashboard/pagination";
import { requirePerm } from "@/lib/viewer";
import { createClient } from "@/lib/supabase/server";
import { ContentList } from "@/components/dashboard/content-list";

export default async function AdminList({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requirePerm("content.manage");
  const { status: raw, page: requested } = await searchParams;
  const status = raw === "draft" || raw === "published" ? raw : undefined;
  const perPage = 20;
  const n = Number(requested);
  const page = Number.isInteger(n) && n > 0 && n < 1000000 ? n : 1;
  const start = (page - 1) * perPage;
  const supabase = await createClient();
  let q = supabase.from("posts").select("id, slug, title, status, updated_at, cover_url, category, featured", { count: "exact" }).order("updated_at", { ascending: false }).order("id").range(start, start + perPage - 1);
  if (status === "published" || status === "draft") q = q.eq("status", status);
  const { data, count, error } = await q;
  if (page > 1 && (error?.code === "PGRST103" || (!error && !data?.length))) {
    redirect(status ? `/admin/posts?status=${status}` : "/admin/posts");
  }
  if (error) throw error;
  return <>
    <ContentList key={`${status ?? "all"}-${page}`} kind="post" rows={data ?? []} filter={status} />
    <Pagination total={count ?? 0} page={page} perPage={perPage} basePath="/admin/posts" params={{ status }} />
  </>;
}
