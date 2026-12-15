import Link from "next/link";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { Check, Clock, X } from "@/lib/icons";
import { formatKes } from "@/lib/utils";

type Tone = "ok" | "wait" | "bad";
/** Result card for the order pages (WhatsApp sent / Paystack result). */
export function OrderStatus({ tone, title, body, reference, amount, items, wa }: {
  tone: Tone; title: string; body: string; reference?: string | null; amount?: number | null;
  items?: { name: string; qty: number }[] | null; wa?: string;
}) {
  const Icon = tone === "ok" ? Check : tone === "wait" ? Clock : X;
  return (
    <div className="mx-auto max-w-xl rounded-[28px] bg-white p-6 text-center ring-1 ring-sand-200 sm:p-10">
      <span className={`mx-auto grid size-16 place-items-center rounded-full ${tone === "ok" ? "bg-brand-600 text-white" : tone === "wait" ? "bg-[#fff1e8] text-accent-600" : "bg-accent-50 text-accent-600"}`}><Icon className="size-8" /></span>
      <h1 className="mt-4 text-2xl font-extrabold text-ink sm:text-3xl">{title}</h1>
      <p className="mt-2 leading-relaxed text-muted">{body}</p>
      {reference && (
        <dl className="mt-6 grid gap-2 rounded-2xl bg-[#f6f8f6] p-4 text-left text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted">Order</dt><dd className="font-mono font-bold text-ink">{reference}</dd></div>
          {amount ? <div className="flex justify-between gap-3"><dt className="text-muted">Total paid or due</dt><dd className="font-bold text-ink">{formatKes(amount)}</dd></div> : null}
          {items?.length ? <div className="border-t border-sand-200 pt-2">{items.map((i) => <p key={i.name} className="text-ink">{i.qty} × {i.name}</p>)}</div> : null}
        </dl>
      )}
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        {wa && <a href={wa} target="_blank" rel="noopener" className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#1fa855] font-bold text-white sm:col-span-2"><WhatsAppIcon className="size-5" />Chat with us on WhatsApp</a>}
        <Link href="/shop" className="flex h-12 items-center justify-center rounded-full bg-brand-600 font-bold text-white hover:bg-brand-700">Keep shopping</Link>
        <Link href="/" className="flex h-12 items-center justify-center rounded-full font-bold text-brand-700 ring-1 ring-sand-200 hover:bg-brand-50">Back to home</Link>
      </div>
    </div>
  );
}
