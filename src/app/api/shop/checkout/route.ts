import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { sendShopOrderToStaff } from "@/lib/email";
import { shopWhatsapp } from "@/lib/shop";
import { shopPayReady, startShopPayment } from "@/lib/shop-pay";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

const Body = z.object({
  channel: z.enum(["paystack", "whatsapp"]),
  items: z.array(z.object({ slug: z.string().regex(/^[a-z0-9-]{1,120}$/), qty: z.number().int().min(1).max(99) })).min(1).max(30),
  customer: z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(9).max(20),
    email: z.string().trim().max(160).optional().default(""),
    delivery_method: z.enum(["delivery", "pickup"]),
    area: z.string().trim().max(120).optional().default(""),
    address: z.string().trim().max(300).optional().default(""),
    notes: z.string().trim().max(600).optional().default(""),
  }),
});

type Order = {
  reference: string; amount: number; items_total: number; delivery_fee: number; name: string; phone: string; email: string | null;
  delivery_method: "delivery" | "pickup"; area: string | null; address: string | null; notes: string | null;
  lines: { slug: string; name: string; unit: number; qty: number }[];
};
const ksh = (n: number) => `KSh ${n.toLocaleString("en-KE")}`;

/** WhatsApp text for an order, priced by the database. */
function orderMessage(o: Order) {
  return [
    `Hello, I would like to place this order from the Safari Shop.`,
    `Order: ${o.reference}`, "",
    ...o.lines.map((l) => `• ${l.qty} × ${l.name}: ${ksh(l.unit * l.qty)}`), "",
    `Items: ${ksh(o.items_total)}`,
    o.delivery_method === "delivery" ? `Delivery: ${o.delivery_fee ? ksh(o.delivery_fee) : "Free"}` : "Pickup: Free",
    `Total: ${ksh(o.amount)}`,
    o.delivery_method === "delivery" ? `Delivery to: ${[o.area, o.address].filter(Boolean).join(", ")}` : "I will pick up the order at Mountain Mall, Thika Road.",
    `Name: ${o.name}`, `Phone: +${o.phone}`,
    o.notes ? `Note: ${o.notes}` : "",
    "", `Please confirm availability.`,
    `${siteUrl()}/shop/checkout/sent?reference=${o.reference}`,
  ].filter((x, i, a) => x !== "" || a[i - 1] !== "").join("\n");
}

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check your details and try again." }, { status: 400 });
  const { channel, items, customer } = parsed.data;
  if (channel === "paystack" && !shopPayReady()) return NextResponse.json({ error: "Card and M-Pesa payment is not available right now. Please order on WhatsApp." }, { status: 503 });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_shop_order", { p_items: items, p_customer: customer, p_channel: channel });
  if (error || !data) {
    const msg = error?.message ?? "";
    const known = /phone|name|email|area|stock|available|product|cart|items/i.test(msg) && msg.length < 160;
    return NextResponse.json({ error: known ? msg : "We could not create your order. Please try again or order on WhatsApp." }, { status: 400 });
  }
  const o = data as Order;

  const delivery = o.delivery_method === "delivery" ? `Delivery (${o.delivery_fee ? ksh(o.delivery_fee) : "free"}): ${[o.area, o.address].filter(Boolean).join(", ")}` : "Pickup at Mountain Mall";
  await sendShopOrderToStaff({ reference: o.reference, amount: o.amount, channel, name: o.name, phone: o.phone, email: o.email, delivery, notes: o.notes, lines: o.lines }).catch(() => false);

  if (channel === "whatsapp") {
    return NextResponse.json({ reference: o.reference, url: `https://wa.me/${shopWhatsapp()}?text=${encodeURIComponent(orderMessage(o))}` });
  }
  const pay = await startShopPayment({ reference: o.reference, amount: o.amount, email: o.email, phone: o.phone, name: o.name });
  if (!pay) return NextResponse.json({ reference: o.reference, error: "Payment could not start. Your order is saved: you can finish it on WhatsApp.", url: `https://wa.me/${shopWhatsapp()}?text=${encodeURIComponent(orderMessage(o))}`, fallback: true }, { status: 502 });
  return NextResponse.json({ reference: o.reference, url: pay.url, access: pay.access });
}
