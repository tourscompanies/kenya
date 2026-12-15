import type { Metadata } from "next";
import { OrderStatus } from "@/components/shop/order-status";
import { shopWhatsapp } from "@/lib/shop";
import { loadOrderSummary } from "@/lib/shop-order";

export const metadata: Metadata = { title: "Order sent", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SentPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const o = await loadOrderSummary((await searchParams).reference);
  const wa = `https://wa.me/${shopWhatsapp()}?text=${encodeURIComponent(o ? `Hello, I am following up on my order ${o.reference}.` : "Hello, I am following up on my shop order.")}`;
  return (
    <main className="min-h-[60vh] bg-[#f6f8f6] px-4 py-10">
      <OrderStatus tone="ok" title="Order saved: finish it on WhatsApp"
        body="WhatsApp should have opened with your order. Press send there and our team will confirm stock, delivery and the final total. If it did not open, use the button below."
        reference={o?.reference} amount={o?.amount} items={o?.items} wa={wa} />
    </main>
  );
}
