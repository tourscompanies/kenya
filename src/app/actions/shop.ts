"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PUBLIC_DATA } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { audit } from "@/lib/viewer";
import { slugify } from "@/lib/utils";
import { cleanRich } from "@/lib/rich-text";

export type ShopFormState = { ok?: boolean; message?: string; errors?: Record<string, string[] | undefined> } | undefined;

/** Each shop action checks its own permission; RLS checks again in the database. */
async function requirePermAction(perm: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: ok } = await supabase.rpc("my_permissions");
  if (!((ok ?? []) as { permission: string }[]).some((r) => r.permission === perm)) throw new Error("You don’t have permission to do that.");
  return supabase;
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string, max: number) => str(fd, k).slice(0, max) || null;
const lines = (v: string) => v.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
/** Photos are https links (uploads) or the site's own /gear/ product photos. */
const httpsOnly = (u: string) => /^https:\/\/[^\s]+$/.test(u) || /^\/gear\/[a-z0-9-]+\.(webp|jpe?g|png)$/.test(u);
const refresh = () => {
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/shop", "layout");
  revalidatePath("/admin/shop", "layout");
};

const productSchema = z.object({
  name: z.string().min(2, "Enter a product name.").max(140),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes.").max(120),
  price: z.coerce.number().int("Whole shillings only.").min(1, "Enter a price.").max(10_000_000),
  salePrice: z.union([z.literal(""), z.coerce.number().int().min(1).max(10_000_000)]),
  stock: z.union([z.literal(""), z.coerce.number().int().min(0).max(100_000)]),
  sort: z.union([z.literal(""), z.coerce.number().int().min(0).max(100_000)]),
});

export async function saveShopProduct(_: ShopFormState, fd: FormData): Promise<ShopFormState> {
  const supabase = await requirePermAction("content.manage");
  const id = str(fd, "id");
  const name = str(fd, "name");
  const parsed = productSchema.safeParse({
    name, slug: str(fd, "slug") || slugify(name), price: str(fd, "price"), salePrice: str(fd, "salePrice"), stock: str(fd, "stock"), sort: str(fd, "sort"),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors, message: "Check the highlighted fields." };
  const d = parsed.data;
  const sale = d.salePrice === "" ? null : d.salePrice;
  if (sale !== null && sale >= d.price) return { errors: { salePrice: ["The sale price must be lower than the price."] }, message: "Check the highlighted fields." };

  const image = str(fd, "imageUrl");
  const gallery = lines(str(fd, "gallery")).filter(httpsOnly).slice(0, 12);
  if (image && !httpsOnly(image)) return { message: "The main photo must be an uploaded photo or an https:// link." };
  const specs: Record<string, string> = {};
  for (const l of lines(str(fd, "specs")).slice(0, 40)) {
    const i = l.indexOf(":");
    if (i > 0) specs[l.slice(0, i).trim().slice(0, 60)] = l.slice(i + 1).trim().slice(0, 200);
  }
  const row = {
    name: d.name, slug: d.slug, price: d.price, sale_price: sale,
    stock: d.stock === "" ? null : d.stock, sort: d.sort === "" ? 100 : d.sort,
    category_id: str(fd, "categoryId") || null,
    brand: opt(fd, "brand", 80), short_description: opt(fd, "shortDescription", 300), description: cleanRich(str(fd, "description"), 20000),
    image_url: image || gallery[0] || null, gallery: gallery.filter((g) => g !== image),
    specs, features: lines(str(fd, "features")).map((x) => x.slice(0, 200)).slice(0, 20),
    featured: fd.get("featured") === "on", published: fd.get("published") === "on",
    meta_title: opt(fd, "metaTitle", 70), meta_description: opt(fd, "metaDescription", 170),
  };
  await audit("shop_product.save", "shop_products", id || null, { name: row.name, price: row.price });
  const res = id ? await supabase.from("shop_products").update(row).eq("id", id) : await supabase.from("shop_products").insert(row);
  if (res.error) return { message: res.error.code === "23505" ? "Another product already uses that web address (slug)." : "We couldn’t save this product." };
  refresh();
  if (!id) redirect("/admin/shop");
  return { ok: true, message: "Saved." };
}

export async function deleteShopProduct(fd: FormData) {
  const supabase = await requirePermAction("content.manage");
  const id = str(fd, "id");
  await audit("shop_product.delete", "shop_products", id);
  await supabase.from("shop_products").delete().eq("id", id);
  refresh();
  redirect("/admin/shop");
}

export async function saveShopCategory(_: ShopFormState, fd: FormData): Promise<ShopFormState> {
  const supabase = await requirePermAction("content.manage");
  const id = str(fd, "id");
  const name = str(fd, "name").slice(0, 80);
  const slug = (str(fd, "slug") || slugify(name)).slice(0, 80);
  if (name.length < 2) return { message: "Enter a category name." };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { message: "The slug can only use lowercase letters, numbers and dashes." };
  const image = str(fd, "imageUrl");
  if (image && !httpsOnly(image)) return { message: "The photo must be an https:// link." };
  const row = { name, slug, description: opt(fd, "description", 300), image_url: image || null, sort: Number(str(fd, "sort")) || 100, published: fd.get("published") === "on" };
  await audit("shop_category.save", "shop_categories", id || null, { name });
  const res = id ? await supabase.from("shop_categories").update(row).eq("id", id) : await supabase.from("shop_categories").insert(row);
  if (res.error) return { message: res.error.code === "23505" ? "That slug is already used." : "We couldn’t save this category." };
  refresh();
  return { ok: true, message: id ? "Saved." : `Added ${name}.` };
}

export async function deleteShopCategory(fd: FormData) {
  const supabase = await requirePermAction("content.manage");
  const id = str(fd, "id");
  await audit("shop_category.delete", "shop_categories", id);
  await supabase.from("shop_categories").delete().eq("id", id);
  refresh();
}

const STATUSES = ["pending", "paid", "confirmed", "dispatched", "completed", "cancelled"] as const;
export async function setShopOrderStatus(fd: FormData) {
  const supabase = await requirePermAction("finance.view");
  const id = str(fd, "id");
  const status = str(fd, "status") as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) return;
  await audit("shop_order.status", "shop_orders", id, { status });
  await supabase.from("shop_orders").update({ status, staff_note: opt(fd, "staffNote", 600) }).eq("id", id);
  revalidatePath("/admin/shop/orders");
  revalidatePath("/admin", "layout");
}
