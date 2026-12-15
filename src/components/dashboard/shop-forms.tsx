"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { saveShopCategory } from "@/app/actions/shop";
import { AreaField, CheckField, FormNotice, ImageUpload, TextField } from "./fields";

export type AdminShopProduct = {
  id: string; slug: string; name: string; brand: string | null; short_description: string | null; description: string | null;
  price: number; sale_price: number | null; stock: number | null; image_url: string | null; gallery: string[] | null;
  specs: Record<string, string> | null; features: string[] | null; featured: boolean; published: boolean; sort: number;
  category_id: string | null; meta_title: string | null; meta_description: string | null;
};

export { ShopProductEditor as ShopProductForm } from "./shop-product-editor";

export function ShopCategoryForm({ c }: { c?: { id: string; name: string; slug: string; description: string | null; image_url: string | null; sort: number; published: boolean } }) {
  const [state, action, pending] = useActionState(saveShopCategory, undefined);
  return (
    <form action={action} className="space-y-3">
      {c && <input type="hidden" name="id" value={c.id} />}
      <FormNotice state={state} />
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_100px]">
        <TextField name="name" label="Name" required defaultValue={c?.name} placeholder="Bags & backpacks" />
        <TextField name="slug" label="Slug" defaultValue={c?.slug} hint="Empty: made from the name." />
        <TextField name="sort" type="number" label="Order" defaultValue={c?.sort ?? 100} />
      </div>
      <AreaField name="description" label="Description" rows={2} maxLength={300} defaultValue={c?.description ?? ""} />
      <div className="max-w-[220px]"><ImageUpload name="imageUrl" label="Photo" defaultValue={c?.image_url} aspect="aspect-video" /></div>
      <div className="flex items-center justify-between gap-3">
        <CheckField name="published" label="Shown in the shop" defaultChecked={c?.published ?? true} />
        <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : c ? "Save" : "Add category"}</Button>
      </div>
    </form>
  );
}
