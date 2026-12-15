import { requirePerm } from "@/lib/viewer";
import { ShopProductForm } from "@/components/dashboard/shop-forms";
import { createClient } from "@/lib/supabase/server";

export default async function NewProduct() {
  await requirePerm("content.manage");
  const { data } = await (await createClient()).from("shop_categories").select("id, name").order("sort").order("name");
  return (
<ShopProductForm p={null} categories={data ?? []} />
  );
}
