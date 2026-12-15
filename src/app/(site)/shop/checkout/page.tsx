import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { shopPayReady } from "@/lib/shop-pay";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false }, alternates: { canonical: "/shop/checkout" } };
export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  return (
    <main className="min-h-[60vh] bg-[#f6f8f6] pb-16">
      <div className="wrap pt-4">
        <Breadcrumbs items={[{ href: "/shop", label: "Shop" }, { href: "/shop/cart", label: "Cart" }, { label: "Checkout" }]} />
        <h1 className="mb-5 mt-4 text-3xl font-extrabold text-ink">Checkout</h1>
        <CheckoutForm payReady={shopPayReady()} />
      </div>
    </main>
  );
}
