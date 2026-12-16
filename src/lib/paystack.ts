import "server-only";
import { redirect } from "next/navigation";
import { siteUrl } from "@/lib/utils";
import { paystackKey } from "@/lib/paystack-key";

export const tables = { plan: "memberships", bid: "rank_claims", verification: "verifications", promo: "departure_promotions", sponsor: "package_sponsorships" } as const;
export type Charge = keyof typeof tables;

export function paymentRef(kind: Charge, id: string) {
  return `TCK-${kind}-${id}`;
}

async function paystack(path: string, body?: object) {
  const key = paystackKey();
  if (!key) return null;
  try {
    const res = await fetch("https://api.paystack.co/transaction/" + path, {
      method: body ? "POST" : "GET",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000), cache: "no-store",
    });
    if (!res.ok) return null;
    const result = await res.json();
    return result.status === true ? result.data : null;
  } catch {
    return null;
  }
}

export async function checkout(kind: Charge, id: string, kes: number, email?: string) {
  const amount = kes * 100;
  if (!email || !Number.isSafeInteger(amount) || amount <= 0) return;
  const reference = paymentRef(kind, id);
  const result = await paystack("initialize", {
    reference, amount, email, currency: "KES",
    callback_url: siteUrl() + "/dashboard/company",
  });
  if (result?.reference === reference && typeof result.authorization_url === "string" &&
      result.authorization_url.startsWith("https://checkout.paystack.com/")) {
    redirect(result.authorization_url);
  }
}

export async function receipt(reference: string, kes: number) {
  const data = await paystack("verify/" + encodeURIComponent(reference));
  if (!data || data.status !== "success" || data.reference !== reference ||
      data.amount !== kes * 100 || kes <= 0 || data.currency !== "KES") {
    return "Payment not confirmed. Check the transaction with our team before paying again.";
  }
  if (data.domain === "test") return "Test transaction only. No money collected.";
  return data.domain === "live" ? "Payment verified. Staff approval is still required." : "Payment unconfirmed.";
}
