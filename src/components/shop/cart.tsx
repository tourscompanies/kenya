"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, ShoppingCart } from "@/lib/icons";
import type { CartLine } from "@/lib/shop";
import { cn } from "@/lib/utils";

/*
 * Cart kept in this browser only (like the Magies shop). Prices shown here are for display:
 * the order is always priced by the database at checkout.
 */
const KEY = "tck-shop-cart-v1";
const EVT = "tck-shop-cart";
let memo: CartLine[] | null = null;
const empty: CartLine[] = [];

function read(): CartLine[] {
  if (memo) return memo;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    memo = Array.isArray(v) ? v.filter((x) => x && typeof x.slug === "string" && Number(x.qty) > 0).slice(0, 30) : [];
  } catch { memo = []; }
  return memo;
}
function write(items: CartLine[]) {
  memo = items;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode */ }
  window.dispatchEvent(new Event(EVT));
}
function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { memo = null; cb(); } };
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", onStorage); };
}

export function useCart() { return useSyncExternalStore(subscribe, read, () => empty); }
export function addToCart(item: Omit<CartLine, "qty">, qty = 1) {
  const items = [...read()];
  const i = items.findIndex((x) => x.slug === item.slug);
  if (i >= 0) items[i] = { ...items[i], ...item, qty: Math.min(99, items[i].qty + qty) };
  else items.push({ ...item, qty: Math.min(99, qty) });
  write(items);
}
export const setCartQty = (slug: string, qty: number) => write(read().map((x) => (x.slug === slug ? { ...x, qty: Math.max(1, Math.min(99, qty)) } : x)));
export const removeFromCart = (slug: string) => write(read().filter((x) => x.slug !== slug));
export const clearCart = () => write([]);
export const ksh = (n: number) => `KSh ${Math.round(n).toLocaleString("en-KE")}`;

export function AddToCart({ item, full, disabled, className }: { item: Omit<CartLine, "qty">; full?: boolean; disabled?: boolean; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(false), 1600); return () => clearTimeout(t); }, [done]);
  const click = () => { addToCart(item); setDone(true); };
  if (full) return (
    <button type="button" onClick={click} disabled={disabled}
      className={cn("inline-flex h-12 items-center justify-center gap-2 rounded-full border-2 border-brand-600 px-5 font-bold text-brand-700 transition hover:bg-brand-50 disabled:opacity-50", className)}>
      {done ? <Check className="size-5" /> : <ShoppingCart className="size-5" />}{done ? "Added to cart" : "Add to cart"}
    </button>
  );
  return (
    <button type="button" onClick={click} disabled={disabled} aria-label={`Add ${item.name} to cart`} title="Add to cart"
      className={cn("relative z-10 grid size-10 shrink-0 place-items-center rounded-full transition disabled:opacity-40", done ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700 hover:bg-brand-600 hover:text-white", className)}>
      {done ? <Check className="size-5" /> : <ShoppingCart className="size-5" />}
    </button>
  );
}

/** Adds the item (once) and goes straight to checkout. */
export function BuyNow({ item, disabled, className }: { item: Omit<CartLine, "qty">; disabled?: boolean; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={disabled || busy}
      onClick={() => { setBusy(true); if (!read().some((x) => x.slug === item.slug)) addToCart(item); window.location.assign("/shop/checkout"); }}
      className={cn("inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent-500 px-6 font-bold text-white shadow-[0_12px_26px_-12px_#ef4300] transition hover:bg-accent-600 disabled:opacity-50", className)}>
      {busy ? "Opening checkout…" : "Buy now"}
    </button>
  );
}

/** Cart button with item count, for the shop bar. */
export function CartLink({ className }: { className?: string }) {
  const items = useCart();
  const count = items.reduce((n, x) => n + x.qty, 0);
  return (
    <Link href="/shop/cart" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className={cn("relative inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-brand-700 pl-3.5 pr-4 text-sm font-bold text-white hover:bg-brand-800", className)}>
      <ShoppingCart className="size-5" />
      <span className="hidden sm:inline">Cart</span>
      <span className="grid h-6 min-w-6 place-items-center rounded-full bg-accent-500 px-1.5 text-xs font-extrabold">{count}</span>
    </Link>
  );
}
