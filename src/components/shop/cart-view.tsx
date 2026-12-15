"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Package, Plus, ShoppingBag, Trash2 } from "@/lib/icons";
import { ksh, removeFromCart, setCartQty, useCart } from "./cart";
import { SHOP_POLICY } from "@/lib/shop-policy";

export function CartView() {
  const items = useCart();
  const total = items.reduce((n, x) => n + x.price * x.qty, 0);
  const count = items.reduce((n, x) => n + x.qty, 0);
  if (!items.length) return (
    <div className="rounded-[28px] bg-white p-8 text-center ring-1 ring-sand-200 sm:p-14">
      <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-50 text-brand-700"><ShoppingBag className="size-8" /></span>
      <h2 className="mt-4 text-2xl font-extrabold text-ink">Your cart is empty</h2>
      <p className="mt-2 text-muted">Add some safari gear and it will wait here for you.</p>
      <Link href="/shop" className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 font-bold text-white hover:bg-brand-700">Browse the shop <ArrowRight className="size-4" /></Link>
    </div>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <ul className="grid gap-3">
        {items.map((x) => (
          <li key={x.slug} className="flex gap-3 rounded-[22px] bg-white p-3 ring-1 ring-sand-200 sm:gap-4">
            <Link href={`/shop/${x.slug}`} className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-sand sm:size-28">
              {x.image ? <Image src={x.image} alt={x.name} fill sizes="112px" className="object-cover" /> : <Package className="absolute inset-0 m-auto size-9 text-brand-200" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/shop/${x.slug}`} className="line-clamp-2 font-bold leading-snug text-ink hover:text-brand-700">{x.name}</Link>
                <button type="button" onClick={() => removeFromCart(x.slug)} aria-label={`Remove ${x.name}`} className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-accent-50 hover:text-accent-600"><Trash2 className="size-4" /></button>
              </div>
              <p className="text-sm text-muted">{ksh(x.price)} each</p>
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <div className="flex items-center rounded-full bg-sand/70 p-1">
                  <button type="button" onClick={() => setCartQty(x.slug, x.qty - 1)} disabled={x.qty <= 1} aria-label="One less" className="grid size-8 place-items-center rounded-full bg-white text-ink shadow-sm disabled:opacity-40"><Minus className="size-4" /></button>
                  <span className="w-9 text-center font-extrabold tabular-nums" aria-live="polite">{x.qty}</span>
                  <button type="button" onClick={() => setCartQty(x.slug, x.qty + 1)} aria-label="One more" className="grid size-8 place-items-center rounded-full bg-white text-ink shadow-sm"><Plus className="size-4" /></button>
                </div>
                <span className="font-extrabold text-ink">{ksh(x.price * x.qty)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <aside className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200 lg:sticky lg:top-[calc(var(--site-header-height)+84px)]">
        <h2 className="text-lg font-extrabold text-ink">Order summary</h2>
        <dl className="mt-3 grid gap-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Items ({count})</dt><dd className="font-bold">{ksh(total)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Delivery in Kenya</dt><dd className="text-right font-bold">{total >= SHOP_POLICY.freeOver ? <span className="text-brand-700">Free</span> : ksh(SHOP_POLICY.deliveryFee)}</dd></div>
          <div className="mt-2 flex justify-between border-t border-sand-200 pt-3 text-base"><dt className="font-bold">Total with delivery</dt><dd className="text-xl font-extrabold">{ksh(total + (total >= SHOP_POLICY.freeOver ? 0 : SHOP_POLICY.deliveryFee))}</dd></div>
          {total < SHOP_POLICY.freeOver && <p className="text-xs font-semibold text-brand-700">Add {ksh(SHOP_POLICY.freeOver - total)} more for free delivery, or pick up free at Mountain Mall.</p>}
        </dl>
        <Link href="/shop/checkout" className="mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-accent-500 font-bold text-white hover:bg-accent-600">Checkout <ArrowRight className="size-4" /></Link>
        <Link href="/shop" className="mt-2 flex h-11 items-center justify-center rounded-full font-bold text-brand-700 hover:bg-brand-50">Keep shopping</Link>
        <p className="mt-2 text-center text-xs text-muted">Prices are checked again when you place the order. <Link href="/shop/delivery-returns" className="underline">Delivery and returns</Link></p>
      </aside>
    </div>
  );
}
