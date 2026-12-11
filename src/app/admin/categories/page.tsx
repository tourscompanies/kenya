import { Trash2 } from "lucide-react";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { CategoryIcon, categoryIcons } from "@/components/site/icons";
import { deleteCategory, saveCategory } from "@/app/actions/admin";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";

export default async function AdminCategories() {
  await requirePerm("companies.manage");
  const supabase = await createClient();
  const [{ data: cats }, { data: used }] = await Promise.all([
    supabase.from("categories").select("id, slug, name, description, icon, sort").order("sort"),
    supabase.from("companies").select("category_id"),
  ]);
  const counts = new Map<number, number>();
  for (const r of used ?? []) if (r.category_id) counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1);
  const input = "h-9 rounded-lg border border-line bg-white px-2.5 text-sm";
  const icons = Object.keys(categoryIcons);
  const Row = ({ c }: { c?: { id: number; slug: string; name: string; description: string | null; icon: string; sort: number } }) => (
    <form action={saveCategory} className="grid items-center gap-2 py-3 md:grid-cols-[40px_1.1fr_1.6fr_120px_80px_auto]">
      {c && <input type="hidden" name="id" value={c.id} />}
      <span className="hidden size-9 place-items-center rounded-lg bg-brand-mint text-brand md:grid"><CategoryIcon name={c?.icon ?? "compass"} className="size-4" /></span>
      <input name="name" required minLength={2} maxLength={60} defaultValue={c?.name} placeholder="New category name" className={input} aria-label="Name" />
      <input name="description" maxLength={200} defaultValue={c?.description ?? ""} placeholder="Short description" className={input} aria-label="Description" />
      <select name="icon" defaultValue={c?.icon ?? "compass"} className={input} aria-label="Icon">{icons.map((i) => <option key={i} value={i}>{i}</option>)}</select>
      <input name="sort" type="number" min={0} defaultValue={c?.sort ?? 100} className={input} aria-label="Order" />
      <span className="flex items-center gap-1.5">
        <button className="h-9 rounded-lg bg-brand px-3 text-xs font-bold text-white">{c ? "Save" : "Add"}</button>
        {c && <span className="text-xs text-muted">{counts.get(c.id) ?? 0} cos.</span>}
      </span>
    </form>
  );
  return (
    <>
      <PageTitle title="Categories" text="Categories shown in the menu, filters and Top 100 boards. A category can only be deleted when no company uses it." />
      <Panel title="Add a category"><Row /></Panel>
      <Bulk table="categories" ops={[{ op: "delete", label: "Delete", tone: "danger", confirm: "Delete {n} categories? Categories still used by companies are kept." }]}>
      <Panel className="mt-5">
        <p className="flex items-center gap-2 pb-2 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all</p>
        <div className="divide-y divide-[#eceef1]">
          {(cats ?? []).map((c) => (
            <div key={c.id} className="flex items-center gap-2">
              <RowCheck id={String(c.id)} label={c.name} />
              <div className="min-w-0 flex-1"><Row c={c} /></div>
              {!counts.get(c.id) && (
                <form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button aria-label={`Delete ${c.name}`} className="grid size-9 place-items-center rounded-lg text-accent hover:bg-accent-soft"><Trash2 className="size-4" /></button></form>
              )}
            </div>
          ))}
        </div>
      </Panel>
      </Bulk>
    </>
  );
}
