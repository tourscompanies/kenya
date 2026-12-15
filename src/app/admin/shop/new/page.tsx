import { requirePerm } from "@/lib/viewer";
import { PageTitle } from "@/components/dashboard/shell";
import { ShopProductForm } from "@/components/dashboard/shop-forms";
import { createClient } from "@/lib/supabase/server";

export default async function NewProduct() {
  await requirePerm("content.manage");
  const { data } = await (await createClient()).from("shop_categories").select("id, name").order("sort").order("name");
  return (
    <>
      <PageTitle title="Add product" />
      <ShopProductForm p={null} categories={data ?? []} />
    </>
  );
}
