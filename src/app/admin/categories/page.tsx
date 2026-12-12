import { Trash2 } from "@/lib/icons";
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
    supabase.from("categories").select("id, slug, name, description, icon, sort, intro, meta_description").order("sort"),
    supabase.from("companies").select("category_ids"),
  ]);
  const counts = new Map<number, number>();
  for (const r of used ?? []) for (const id of (r.category_ids ?? []) as number[]) counts.set(id, (counts.get(id) ?? 0) + 1);
  const input = "h-9 rounded-lg border border-line bg-white px-2.5 text-sm";
  const icons = Object.keys(categoryIcons);
  const Row = ({ c }: { c?: { id: number; slug: string; name: string; description: string | null; icon: string; sort: number; intro: string | null; meta_description: string | null } }) => (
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
      {c && (
        <details className="md:col-span-6">
          <summary className="cursor-pointer text-xs font-bold text-brand">Edit landing page text · <a href={`/${c.slug}-in-kenya`} target="_blank" className="font-semibold text-muted underline">/{c.slug}-in-kenya ↗</a></summary>
          <div className="mt-2 grid gap-2">
            <textarea name="intro" rows={5} maxLength={4000} defaultValue={c.intro ?? ""} placeholder="Introduction shown on the category page. Leave a blank line between paragraphs." className="w-full rounded-lg border border-line p-2.5 text-sm" aria-label="Page introduction" />
            <input name="metaDescription" maxLength={170} defaultValue={c.meta_description ?? ""} placeholder="Google description (up to 170 characters)" className={input} aria-label="Meta description" />
          </div>
        </details>
      )}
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
