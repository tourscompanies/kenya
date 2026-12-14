import Form from "next/form";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { PageTitle } from "@/components/dashboard/shell";
import { OrderEditor, type OrderCompany } from "./order-editor";

export default async function ListingOrderPage({ searchParams }: { searchParams: Promise<{ kind?: string; board?: string }> }) {
  await requirePerm("listings.feature");
  const sp = await searchParams;
  const db = await createClient();
  const kind = sp.kind === "top100" ? "top100" : "featured";
  const [cats, counties] = await Promise.all([
    db.from("categories").select("slug,name").order("sort"),
    db.from("counties").select("slug,name").order("name"),
  ]);
  const boards = [{ value: "overall", label: "Overall / homepage" }, ...(cats.data ?? []).map((c) => ({ value: "category:" + c.slug, label: c.name })), ...(counties.data ?? []).map((c) => ({ value: "county:" + c.slug, label: c.name + " County" }))];
  const board = boards.some((b) => b.value === sp.board) ? sp.board! : "overall";
  const [scope, slug] = board.split(":");
  const [saved, candidates, automatic] = await Promise.all([
    db.from("company_display_orders").select("company_ids").eq("kind", kind).eq("board", board).maybeSingle(),
    db.rpc("company_order_candidates", { p_kind: kind, p_board: board }).range(0, 999),
    kind === "top100"
      ? db.rpc("rank_board", { p_scope: scope, p_slug: slug ?? null, lim: 100, off: 0 })
      : db.rpc("featured_members", { min_level: board === "overall" ? 3 : 2, cat_slug: scope === "category" ? slug : null, county_slug: scope === "county" ? slug : null, lim: 24 }),
  ]);
  const all = (candidates.data ?? []) as OrderCompany[];
  const available = new Set(all.map((c) => c.id));
  const autoIds = ((automatic.data ?? []) as { id?: string; company_id?: string }[]).map((r) => r.company_id ?? r.id ?? "").filter((id) => available.has(id));
  const ids = ((saved.data?.company_ids ?? autoIds) as string[]).filter((id) => available.has(id));
  return <>
    <PageTitle title="Arrange listings" text="Drag companies to change their public display position. Each homepage, category and county board has its own order." />
    <Form action="/admin/listing-order" prefetch={false} className="mb-4 flex flex-wrap items-end gap-3 rounded-xl bg-white p-4">
      <label className="grid gap-1 text-sm font-semibold">Section<select name="kind" defaultValue={kind} className="h-10 rounded-lg border border-line px-3"><option value="featured">Featured companies</option><option value="top100">Top 100 (editorial)</option></select></label>
      <label className="grid gap-1 text-sm font-semibold">Board<select name="board" defaultValue={board} className="h-10 max-w-full rounded-lg border border-line px-3">{boards.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}</select></label>
      <button className="h-10 rounded-lg bg-brand px-4 text-sm font-bold text-white">Open board</button>
    </Form>
    {saved.error || candidates.error || automatic.error ? <p role="alert" className="rounded-xl bg-white p-4 text-sm text-accent">Unable to load the board. Reload before making changes.</p> :
      <OrderEditor key={kind + ":" + board} kind={kind} board={board} candidates={all} initialIds={ids} automaticIds={autoIds} hasSaved={!!saved.data} />}
  </>;
}
