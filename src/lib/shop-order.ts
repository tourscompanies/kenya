import "server-only";
import { createAnonClient } from "@/lib/supabase/public";
import { SHOP_REF } from "@/lib/shop-pay";

export type ShopOrderSummary = { reference: string; amount: number; status: string; channel: string; delivery_method: string; items: { name: string; qty: number }[] };
/** Public summary of one order by its reference (no customer details). */
export async function loadOrderSummary(reference: string | undefined): Promise<ShopOrderSummary | null> {
  if (!reference || !SHOP_REF.test(reference)) return null;
  const { data } = await createAnonClient().rpc("shop_order_summary", { p_reference: reference });
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  const items = Array.isArray(row.items) ? row.items.map((i: { name?: string; qty?: number }) => ({ name: String(i.name ?? ""), qty: Number(i.qty ?? 1) })) : [];
  return { ...row, items } as ShopOrderSummary;
}
