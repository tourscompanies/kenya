import { notFound } from "next/navigation";
import { requirePerm } from "@/lib/viewer";
import { ShopProductForm, type AdminShopProduct } from "@/components/dashboard/shop-forms";
import { deleteShopProduct } from "@/app/actions/shop";
import { createClient } from "@/lib/supabase/server";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requirePerm("content.manage");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const [{ data }, { data: cats }] = await Promise.all([
    supabase.from("shop_products").select("*").eq("id", id).maybeSingle(),
    supabase.from("shop_categories").select("id, name").order("sort").order("name"),
  ]);
  if (!data) notFound();
  return (
    <>
      <form id="delete-product" action={deleteShopProduct} hidden><input type="hidden" name="id" value={data.id} /></form>
      <ShopProductForm p={data as AdminShopProduct} categories={cats ?? []} deleteFormId="delete-product" />
    </>
  );
}
