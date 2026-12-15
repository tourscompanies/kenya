"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { saveShopCategory, saveShopProduct } from "@/app/actions/shop";
import { AreaField, CheckField, FormNotice, ImageUpload, MultiImageUpload, SelectField, TextField } from "./fields";

export type AdminShopProduct = {
  id: string; slug: string; name: string; brand: string | null; short_description: string | null; description: string | null;
  price: number; sale_price: number | null; stock: number | null; image_url: string | null; gallery: string[] | null;
  specs: Record<string, string> | null; features: string[] | null; featured: boolean; published: boolean; sort: number;
  category_id: string | null; meta_title: string | null; meta_description: string | null;
};
const card = "space-y-4 rounded-xl bg-white p-6 shadow-[0_2px_6px_#22303e0d]";

export function ShopProductForm({ p, categories }: { p: AdminShopProduct | null; categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveShopProduct, undefined);
  const specs = Object.entries(p?.specs ?? {}).map(([k, v]) => `${k}: ${v}`).join("\n");
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_320px]">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="space-y-6">
        <div className={card}>
          <FormNotice state={state} />
          <div className="grid gap-4 md:grid-cols-2">
            <TextField name="name" label="Product name" required defaultValue={p?.name} state={state} className="md:col-span-2" placeholder="e.g. 8x42 safari binoculars" />
            <TextField name="slug" label="Web address (slug)" defaultValue={p?.slug} state={state} hint="Leave empty to make one from the name. Avoid changing it once live." />
            <SelectField name="categoryId" label="Category" defaultValue={p?.category_id ?? ""} options={[["", "No category"], ...categories.map((c) => [c.id, c.name] as [string, string])]} />
            <TextField name="brand" label="Brand" defaultValue={p?.brand ?? ""} />
          </div>
          <AreaField name="shortDescription" label="Short summary" rows={2} maxLength={300} defaultValue={p?.short_description ?? ""} hint="One or two sentences under the product name." />
          <AreaField name="description" label="Description" rows={9} maxLength={8000} defaultValue={p?.description ?? ""} hint="Blank line between paragraphs. Start lines with “- ” for a list and “## ” for a heading. Facts only." />
        </div>
        <div className={card}>
          <h2 className="font-bold">Features and specifications</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <AreaField name="features" label="Key features (one per line)" rows={6} defaultValue={(p?.features ?? []).join("\n")} />
            <AreaField name="specs" label="Specifications (Name: value, one per line)" rows={6} defaultValue={specs} placeholder={"Weight: 650 g\nMagnification: 8x"} />
          </div>
        </div>
        <div className={card}>
          <h2 className="font-bold">Search engines</h2>
          <TextField name="metaTitle" label="SEO title" maxLength={70} defaultValue={p?.meta_title ?? ""} hint="Optional. Default: “Name Price in Kenya”." />
          <AreaField name="metaDescription" label="SEO description" rows={2} maxLength={170} defaultValue={p?.meta_description ?? ""} hint="Optional, 120 to 165 characters." />
        </div>
      </div>
      <div className="space-y-5">
        <div className={card}>
          <div className="grid grid-cols-2 gap-3">
            <TextField name="price" type="number" min={1} step={1} label="Price (KSh)" required defaultValue={p?.price} state={state} />
            <TextField name="salePrice" type="number" min={1} step={1} label="Sale price" defaultValue={p?.sale_price ?? ""} state={state} hint="Only a real discount." />
            <TextField name="stock" type="number" min={0} step={1} label="Stock" defaultValue={p?.stock ?? ""} state={state} hint="Empty: not tracked." />
            <TextField name="sort" type="number" label="Order" defaultValue={p?.sort ?? 100} state={state} />
          </div>
          <CheckField name="published" label="Shown in the shop" defaultChecked={p?.published ?? false} />
          <CheckField name="featured" label="Top pick (shown first)" defaultChecked={p?.featured ?? false} />
        </div>
        <div className={card}>
          <ImageUpload name="imageUrl" label="Main photo" defaultValue={p?.image_url} aspect="aspect-square max-w-[240px]" />
          <MultiImageUpload name="gallery" label="More photos" defaultValue={p?.gallery ?? []} max={10} />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : p ? "Save product" : "Add product"}</Button>
      </div>
    </form>
  );
}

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
