import "server-only";
import { siteUrl } from "@/lib/utils";

/* Paystack for shop orders. The secret key lives only in the hosting environment (PAYSTACK_SECRET_KEY). */
const KEY = () => process.env.PAYSTACK_SECRET_KEY ?? "";
export const shopPayReady = () => /^sk_(live|test)_[A-Za-z0-9]+$/.test(KEY());
export const SHOP_REF = /^TCK-SHOP-\d{6}-[A-F0-9]{6}$/;

async function call(path: string, body?: object) {
  try {
    const r = await fetch("https://api.paystack.co/transaction/" + path, {
      method: body ? "POST" : "GET",
      headers: { Authorization: "Bearer " + KEY(), "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined, cache: "no-store", signal: AbortSignal.timeout(12000),
    });
    const j = await r.json().catch(() => null);
    return r.ok && j?.status === true ? j.data : null;
  } catch { return null; }
}

/** Starts a payment for an order; returns the Paystack checkout URL and the access code the pop-up uses, or null. */
export async function startShopPayment(o: { reference: string; amount: number; email: string | null; phone: string; name: string }) {
  if (!shopPayReady() || !SHOP_REF.test(o.reference) || !(o.amount > 0)) return null;
  const data = await call("initialize", {
    reference: o.reference, amount: o.amount * 100, currency: "KES",
    email: o.email || `${o.phone}@customers.tourcompaniesinkenya.co.ke`,
    callback_url: `${siteUrl()}/shop/checkout/complete?reference=${encodeURIComponent(o.reference)}`,
    channels: ["mobile_money", "card"],
    metadata: { order_reference: o.reference, phone: o.phone, name: o.name, cancel_action: `${siteUrl()}/shop/checkout` },
  });
  const url = data?.authorization_url;
  if (typeof url !== "string" || !url.startsWith("https://checkout.paystack.com/")) return null;
  const access = typeof data?.access_code === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(data.access_code) ? data.access_code : null;
  return { url, access };
}

export type ShopPayState = { state: "paid" | "pending" | "failed" | "unknown"; test?: boolean; channel?: string; paidAt?: string | null };
/** Asks Paystack for the true state of an order's payment (amount must match the order). */
export async function checkShopPayment(reference: string, amount: number): Promise<ShopPayState> {
  if (!shopPayReady() || !SHOP_REF.test(reference)) return { state: "unknown" };
  const tx = await call("verify/" + encodeURIComponent(reference));
  if (!tx) return { state: "unknown" };
  if (tx.status === "success" && tx.currency === "KES" && tx.amount === amount * 100 && tx.reference === reference)
    return { state: "paid", test: tx.domain === "test", channel: tx.channel, paidAt: tx.paid_at ?? null };
  if (tx.status === "failed" || tx.status === "abandoned") return { state: "failed" };
  return { state: "pending" };
}
