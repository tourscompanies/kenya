import { paystackReady } from "@/lib/paystack-key";
import Link from "next/link";
import { paymentRef, receipt, tables, type Charge } from "@/lib/paystack";
import { createClient } from "@/lib/supabase/server";

export async function PaymentNotice({ reference }: { reference?: string }) {
  if (typeof reference !== "string") return null;
  const match = /^TCK-(plan|bid|verification|promo|sponsor)-([a-f0-9-]{36})$/.exec(reference);
  if (!match) return null;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: company } = await sb.from("companies").select("id").eq("owner_id", user.id).maybeSingle();
  if (!company) return null;
  const { data } = await sb.from(tables[match[1] as Charge]).select("amount")
    .eq("company_id", company.id).eq("id", match[2]).maybeSingle();
  if (!data) return null;
  return <p role="status" className="mb-4 rounded-xl bg-white p-4 text-sm">{await receipt(reference, data.amount)} Reference {reference}</p>;
}

export async function PaymentCheck({ kind, id, amount, check }: { kind: Charge; id: string; amount: number; check?: string }) {
  if (!paystackReady() || amount <= 0) return null;
  const reference = paymentRef(kind, id);
  if (check !== id) return <Link prefetch={false} className="block text-xs text-brand underline" href={`?status=pending&check=${id}#check-${id}`}>Check Paystack</Link>;
  return <span id={`check-${id}`} className="block max-w-56 break-words text-xs">{await receipt(reference, amount)} {reference}</span>;
}
