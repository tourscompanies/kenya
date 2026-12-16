"use client";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock, Package, ShoppingBag, Truck, Store } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { clearCart, ksh, useCart } from "./cart";
import { SHOP_POLICY, deliveryFee } from "@/lib/shop-policy";

type Busy = null | "paystack" | "whatsapp";
type Popup = { resumeTransaction: (code: string, cb: { onSuccess?: () => void; onCancel?: () => void; onError?: () => void }) => void };
declare global { interface Window { PaystackPop?: new () => Popup } }

/** Loads Paystack's pop-up script once. Resolves false if it can't load (then we fall back to the Paystack page). */
let popupScript: Promise<boolean> | null = null;
function loadPaystack(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.PaystackPop) return Promise.resolve(true);
  popupScript ??= new Promise<boolean>((resolve) => {
    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v2/inline.js"; s.async = true;
    s.onload = () => resolve(!!window.PaystackPop);
    s.onerror = () => { popupScript = null; resolve(false); };
    document.head.appendChild(s);
  });
  return popupScript;
}
const input = "h-12 w-full rounded-xl border border-sand-200 bg-white px-3.5 text-[15px] outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";

/** One-page checkout: contact, delivery or pickup, summary, then pay with Paystack or send the order on WhatsApp. */
export function CheckoutForm({ payReady }: { payReady: boolean }) {
  const items = useCart();
  const [method, setMethod] = useState<"delivery" | "pickup">("delivery");
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState<string | null>(null);
  // A cancelled pop-up keeps its order: paying again with the same cart reopens it instead of making a new order.
  const open = useRef<{ key: string; reference: string; access: string; url: string } | null>(null);
  const itemsTotal = items.reduce((n, x) => n + x.price * x.qty, 0);
  const fee = deliveryFee(itemsTotal, method);
  const total = itemsTotal + fee;
  const count = items.reduce((n, x) => n + x.qty, 0);

  async function submit(channel: "paystack" | "whatsapp", form: HTMLFormElement) {
    if (channel === "paystack" && !payReady) { setError("Card and M-Pesa payment is being set up. Please order on WhatsApp for now."); return; }
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    setBusy(channel); setError(""); setFallback(null);
    const cartKey = JSON.stringify([items.map((x) => [x.slug, x.qty]), method, v("name"), v("phone"), v("email"), v("area"), v("address")]);
    if (channel === "paystack") loadPaystack();
    if (channel === "paystack" && open.current?.key === cartKey) { await popUp(open.current); return; }
    // Open the WhatsApp tab straight away so pop-up blockers allow it, then point it at the order.
    const tab = channel === "whatsapp" ? window.open("about:blank", "_blank") : null;
    try {
      const r = await fetch("/api/shop/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel, items: items.map((x) => ({ slug: x.slug, qty: x.qty })),
          customer: { name: v("name"), phone: v("phone"), email: v("email"), delivery_method: method, area: v("area"), address: v("address"), notes: v("notes") },
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) {
        tab?.close();
        setError(j.error || "Something went wrong. Please try again.");
        if (j.fallback && j.url) { setFallback(j.url); clearCart(); }
        setBusy(null);
        return;
      }
      if (channel === "paystack") {
        open.current = { key: cartKey, reference: j.reference, access: j.access ?? "", url: j.url };
        await popUp(open.current);
        return;
      }
      clearCart();
      if (tab) tab.location.href = j.url; else window.open(j.url, "_blank");
      window.location.assign(`/shop/checkout/sent?reference=${encodeURIComponent(j.reference)}`);
    } catch {
      tab?.close();
      setError("No connection. Check your internet and try again.");
      setBusy(null);
    }
  }

  /** Opens the Paystack pop-up on this page; if it can't load, goes to the Paystack payment page instead. */
  async function popUp(p: { reference: string; access: string; url: string }) {
    const done = `/shop/checkout/complete?reference=${encodeURIComponent(p.reference)}`;
    if (!p.access || !(await loadPaystack()) || !window.PaystackPop) { window.location.assign(p.url); return; }
    try {
      new window.PaystackPop().resumeTransaction(p.access, {
        onSuccess: () => { clearCart(); window.location.assign(done); },
        onCancel: () => { setBusy(null); setError("Payment cancelled. Your order is saved: tap Pay now to try again, or order on WhatsApp."); },
        onError: () => window.location.assign(p.url),
      });
    } catch { window.location.assign(p.url); }
  }

  if (!items.length && !fallback) return (
    <div className="rounded-[28px] bg-white p-8 text-center ring-1 ring-sand-200 sm:p-14">
      <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-50 text-brand-700"><ShoppingBag className="size-8" /></span>
      <h2 className="mt-4 text-2xl font-extrabold text-ink">Your cart is empty</h2>
      <Link href="/shop" className="mt-5 inline-flex h-12 items-center rounded-full bg-brand-600 px-6 font-bold text-white">Browse the shop</Link>
    </div>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit("paystack", e.currentTarget); }}
      className="grid gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:pb-0">
      <div className="grid gap-5">
        <fieldset className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200 sm:p-6">
          <legend className="sr-only">Your details</legend>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink"><span className="grid size-7 place-items-center rounded-full bg-brand-600 text-sm text-white">1</span>Your details</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-bold text-ink sm:col-span-2">Full name<input name="name" required minLength={2} maxLength={80} autoComplete="name" className={input} /></label>
            <label className="grid gap-1.5 text-sm font-bold text-ink">Phone (M-Pesa)<input name="phone" required type="tel" inputMode="tel" placeholder="0712 345 678" pattern="[0-9+ ]{9,16}" autoComplete="tel" className={input} /></label>
            <label className="grid gap-1.5 text-sm font-bold text-ink">Email <span className="font-medium text-muted">(for your receipt)</span><input name="email" type="email" maxLength={120} autoComplete="email" className={input} /></label>
          </div>
        </fieldset>

        <fieldset className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200 sm:p-6">
          <legend className="sr-only">Delivery</legend>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink"><span className="grid size-7 place-items-center rounded-full bg-brand-600 text-sm text-white">2</span>Delivery</h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {([["delivery", Truck, "Deliver to me", itemsTotal >= SHOP_POLICY.freeOver ? "Free anywhere in Kenya, 1 to 3 days" : `KSh ${SHOP_POLICY.deliveryFee} anywhere in Kenya, 1 to 3 days`], ["pickup", Store, "Pick up free", "Mountain Mall, Thika Road, Nairobi"]] as const).map(([v, Icon, t, d]) => (
              <button key={v} type="button" onClick={() => setMethod(v)} aria-pressed={method === v}
                className={cn("flex flex-col items-start gap-1 rounded-2xl p-3.5 text-left ring-2 transition", method === v ? "bg-brand-50 ring-brand-600" : "bg-white ring-sand-200 hover:ring-brand-300")}>
                <Icon className={cn("size-5", method === v ? "text-brand-700" : "text-muted")} />
                <span className="font-bold text-ink">{t}</span>
                <span className="text-xs leading-snug text-muted">{d}</span>
              </button>
            ))}
          </div>
          {method === "delivery" && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-bold text-ink">Town or area<input name="area" required minLength={2} maxLength={80} placeholder="e.g. Westlands, Nairobi" autoComplete="address-level2" className={input} /></label>
              <label className="grid gap-1.5 text-sm font-bold text-ink">Address or landmark<input name="address" maxLength={200} placeholder="Building, street or landmark" autoComplete="street-address" className={input} /></label>
            </div>
          )}
          <label className="mt-3 grid gap-1.5 text-sm font-bold text-ink">Note <span className="font-medium text-muted">(optional)</span>
            <textarea name="notes" rows={3} maxLength={500} placeholder="Sizes, colours, the best time to reach you…" className={cn(input, "h-auto py-3")} />
          </label>
        </fieldset>
      </div>

      <aside className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200 sm:p-6 lg:sticky lg:top-[calc(var(--site-header-height)+84px)]">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink"><span className="grid size-7 place-items-center rounded-full bg-brand-600 text-sm text-white">3</span>Your order</h2>
        <ul className="mt-4 grid max-h-72 gap-3 overflow-y-auto">
          {items.map((x) => (
            <li key={x.slug} className="flex items-center gap-3">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-sand">
                {x.image ? <Image src={x.image} alt="" fill sizes="56px" className="object-cover" /> : <Package className="absolute inset-0 m-auto size-6 text-brand-200" />}
                <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-white">{x.qty}</span>
              </span>
              <span className="line-clamp-2 min-w-0 flex-1 text-sm font-semibold text-ink">{x.name}</span>
              <span className="text-sm font-bold">{ksh(x.price * x.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 grid gap-2 border-t border-sand-200 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Items ({count})</dt><dd className="font-bold">{ksh(itemsTotal)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Delivery</dt><dd className="text-right font-bold">{fee === 0 ? <span className="text-brand-700">Free</span> : ksh(fee)}</dd></div>
          <div className="flex justify-between pt-1 text-base"><dt className="font-bold">Total</dt><dd className="text-xl font-extrabold">{ksh(total)}</dd></div>
        </dl>

        {error && <p role="alert" className="mt-4 rounded-xl bg-accent-50 p-3 text-sm font-semibold text-accent-700">{error}</p>}
        {fallback && <a href={fallback} target="_blank" rel="noopener" className="mt-2 flex h-12 items-center justify-center gap-2 rounded-full bg-[#1fa855] font-bold text-white"><WhatsAppIcon className="size-5" />Finish on WhatsApp</a>}

        <div className="mt-4 hidden gap-2.5 lg:grid">
          <button type="submit" disabled={!!busy} className={cn("flex h-13 items-center justify-center gap-2 rounded-full bg-accent-500 py-3.5 font-bold text-white shadow-[0_12px_26px_-12px_#ef4300] hover:bg-accent-600 disabled:opacity-60", !payReady && "opacity-60")}>
            <Lock className="size-5" />{busy === "paystack" ? "Opening Paystack…" : `Pay now · ${ksh(total)}`}
          </button>
          <p className="-mt-1 text-center text-xs font-semibold text-muted">{payReady ? "M-Pesa or card, in a secure Paystack window" : "Card and M-Pesa payment opens soon"}</p>
          <button type="button" disabled={!!busy} onClick={(e) => submit("whatsapp", e.currentTarget.form!)}
            className="flex items-center justify-center gap-2 rounded-full bg-[#1fa855] py-3.5 font-bold text-white hover:bg-[#178a45] disabled:opacity-60">
            <WhatsAppIcon className="size-5" />{busy === "whatsapp" ? "Saving your order…" : "Order on WhatsApp"}
          </button>
        </div>
        <p className="mt-3 text-center text-xs leading-relaxed text-muted">
          {payReady ? "Payments are processed by Paystack. We never see your card or M-Pesa PIN. " : ""}On WhatsApp our team confirms stock before you pay. {method === "pickup" ? `Pickup: ${SHOP_POLICY.pickup}. ` : `Free delivery on orders over KSh ${SHOP_POLICY.freeOver.toLocaleString("en-KE")}. `}<Link href="/shop/delivery-returns" className="font-semibold text-brand-700 underline">Delivery and returns</Link>
        </p>
      </aside>

      {/* Phone: sticky pay bar */}
      <div data-bottom-cta className="fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white px-3 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_#0b2a1c14] lg:hidden">
        <div className="mx-auto flex max-w-xl gap-2">
          <button type="button" disabled={!!busy} onClick={(e) => submit("whatsapp", e.currentTarget.form!)} aria-label="Order on WhatsApp"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1fa855] font-bold text-white disabled:opacity-60">
            <WhatsAppIcon className="size-5" />
          </button>
          <button type="submit" disabled={!!busy} className={cn("flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent-500 font-bold text-white disabled:opacity-60", !payReady && "opacity-60")}>
            <Lock className="size-4" />{busy === "paystack" ? "Opening Paystack…" : `Pay now · ${ksh(total)}`}
          </button>
        </div>
      </div>
    </form>
  );
}
