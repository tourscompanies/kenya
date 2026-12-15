import { requirePerm } from "@/lib/viewer";
import { Trash2 } from "@/lib/icons";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { ShopCategoryForm } from "@/components/dashboard/shop-forms";
import { deleteShopCategory } from "@/app/actions/shop";
import { createClient } from "@/lib/supabase/server";

export default async function ShopCategories() {
  await requirePerm("content.manage");
  const { data } = await (await createClient()).from("shop_categories").select("id, name, slug, description, image_url, sort, published").order("sort").order("name");
  return (
    <>
      <PageTitle title="Shop categories" text="Categories appear as filter chips on /shop. Deleting one keeps its products (they become uncategorised)." />
      <div className="grid gap-5">
        <Panel title="Add a category"><ShopCategoryForm /></Panel>
        {(data ?? []).map((c) => (
          <Panel key={c.id} title={c.name} action={
            <form action={deleteShopCategory}><input type="hidden" name="id" value={c.id} />
              <button className="inline-flex items-center gap-1 text-xs font-bold text-[#b83300] hover:underline"><Trash2 className="size-3.5" />Delete</button>
            </form>}>
            <ShopCategoryForm c={c} />
          </Panel>
        ))}
      </div>
    </>
  );
}
