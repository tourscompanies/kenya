import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { waNumber } from "@/lib/utils";

/* Shop data (travel gear sold by Tour Companies in Kenya). Reads use the public client: only published rows. */

export type ShopCategory = { id: string; slug: string; name: string; description: string | null; image_url: string | null; sort: number };
export type ShopProduct = {
  id: string; slug: string; name: string; brand: string | null; short_description: string | null; description: string | null;
  price: number; sale_price: number | null; stock: number | null; image_url: string | null; gallery: string[];
  specs: Record<string, string>; features: string[]; featured: boolean; category_id: string | null;
  meta_title: string | null; meta_description: string | null; updated_at: string;
  category?: { slug: string; name: string } | null;
};
export type CartLine = { slug: string; name: string; price: number; image: string | null; qty: number };

const COLS = "id, slug, name, brand, short_description, description, price, sale_price, stock, image_url, gallery, specs, features, featured, category_id, meta_title, meta_description, updated_at, category:shop_categories(slug, name)";

export const loadShopCategories = cache(async (): Promise<ShopCategory[]> => {
  const { data } = await createPublicClient().from("shop_categories").select("id, slug, name, description, image_url, sort").eq("published", true).order("sort").order("name");
  return (data ?? []) as ShopCategory[];
});

export const loadShopProducts = cache(async (): Promise<ShopProduct[]> => {
  const { data } = await createPublicClient().from("shop_products").select(COLS).eq("published", true).order("featured", { ascending: false }).order("sort").order("name").limit(500);
  return (data ?? []) as unknown as ShopProduct[];
});

export const loadShopProduct = cache(async (slug: string): Promise<ShopProduct | null> => {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const { data } = await createPublicClient().from("shop_products").select(COLS).eq("slug", slug).eq("published", true).maybeSingle();
  return (data ?? null) as unknown as ShopProduct | null;
});

export const unitPrice = (p: Pick<ShopProduct, "price" | "sale_price">) => p.sale_price ?? p.price;
export const savePct = (p: Pick<ShopProduct, "price" | "sale_price">) => (p.sale_price ? Math.round((1 - p.sale_price / p.price) * 100) : 0);
export const inStock = (p: Pick<ShopProduct, "stock">) => p.stock === null || p.stock > 0;

/** The shop's WhatsApp number (digits only, 2547…). */
export const shopWhatsapp = () => waNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) ?? "254701374079";

/** Paragraphs and "- " bullet lists from the plain-text product description. */
export function descriptionBlocks(text: string | null | undefined) {
  const blocks: ({ kind: "p"; text: string } | { kind: "ul"; items: string[] } | { kind: "h"; text: string })[] = [];
  for (const chunk of (text ?? "").replace(/\r/g, "").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => /^[-*•]\s+/.test(l))) blocks.push({ kind: "ul", items: lines.map((l) => l.replace(/^[-*•]\s+/, "")) });
    else if (lines.length === 1 && /^#{1,3}\s+/.test(lines[0])) blocks.push({ kind: "h", text: lines[0].replace(/^#{1,3}\s+/, "") });
    else blocks.push({ kind: "p", text: lines.join(" ") });
  }
  return blocks;
}

export { SHOP_POLICY, deliveryFee, merchantImage } from "./shop-policy";
