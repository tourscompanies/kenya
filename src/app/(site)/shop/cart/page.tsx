import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { CartView } from "@/components/shop/cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false, follow: true }, alternates: { canonical: "/shop/cart" } };

export default function CartPage() {
  return (
    <main className="min-h-[60vh] bg-[#f6f8f6] pb-16">
      <div className="wrap pt-4">
        <Breadcrumbs items={[{ href: "/shop", label: "Shop" }, { label: "Cart" }]} />
        <h1 className="mb-5 mt-4 text-3xl font-extrabold text-ink">Your cart</h1>
        <CartView />
      </div>
    </main>
  );
}
