import type { Metadata } from "next";
import { OrderStatus } from "@/components/shop/order-status";
import { shopWhatsapp } from "@/lib/shop";
import { loadOrderSummary } from "@/lib/shop-order";
import { checkShopPayment } from "@/lib/shop-pay";

export const metadata: Metadata = { title: "Payment", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Paystack returns here. We ask Paystack directly for the payment state; the URL alone proves nothing. */
export default async function CompletePage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const o = await loadOrderSummary((await searchParams).reference);
  const pay = o ? await checkShopPayment(o.reference, o.amount) : { state: "unknown" as const };
  const wa = `https://wa.me/${shopWhatsapp()}?text=${encodeURIComponent(o ? `Hello, about my order ${o.reference}.` : "Hello, about my shop order.")}`;
  const view = !o
    ? { tone: "bad" as const, title: "We could not find that order", body: "If you paid, do not worry: send us your M-Pesa or card receipt on WhatsApp and we will match it." }
    : pay.state === "paid"
      ? { tone: "ok" as const, title: "Payment received. Thank you!", body: "Your order is paid. Our team will contact you on your phone to confirm delivery or pickup." }
      : pay.state === "failed"
        ? { tone: "bad" as const, title: "The payment did not go through", body: "Nothing was charged for this attempt. You can try again from your cart or finish the order on WhatsApp." }
        : { tone: "wait" as const, title: "We are confirming your payment", body: "This can take a minute. Refresh this page shortly. If money left your account, we will match it to your order." };
  return (
    <main className="min-h-[60vh] bg-[#f6f8f6] px-4 py-10">
      {pay.state === "paid" && <ClearCart />}
      <OrderStatus {...view} reference={o?.reference} amount={o?.amount} items={o?.items} wa={wa} />
    </main>
  );
}

function ClearCart() {
  return <script dangerouslySetInnerHTML={{ __html: `try{localStorage.removeItem("tck-shop-cart-v1")}catch(e){}` }} />;
}
