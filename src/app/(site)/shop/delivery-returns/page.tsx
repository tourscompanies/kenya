import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import Link from "next/link";
import { MapPin, RotateCcw, ShieldCheck, Truck } from "@/lib/icons";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { JsonLd, webPageLd } from "@/lib/schema";
import { SHOP_POLICY, shopWhatsapp } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Shop Delivery and Returns Policy",
  description: `Safari Shop delivery and returns: KSh ${SHOP_POLICY.deliveryFee} delivery anywhere in Kenya in 1 to 3 days, free over KSh 10,000, free pickup on Thika Road and ${SHOP_POLICY.returnDays}-day returns.`,
  alternates: { canonical: "/shop/delivery-returns" },
};

const ksh = (n: number) => `KSh ${n.toLocaleString("en-KE")}`;

export default function DeliveryReturns() {
  const wa = `https://wa.me/${shopWhatsapp()}?text=${encodeURIComponent("Hello, I need help with a shop order. My order number is: ")}`;
  const block = "rounded-[24px] bg-white p-5 ring-1 ring-sand-200 sm:p-7";
  const h2 = "flex items-center gap-2.5 text-xl font-extrabold text-ink";
  const icon = "grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700";
  return (
    <main className="bg-[#f6f8f6] pb-16">
      <JsonLd data={webPageLd("WebPage", "/shop/delivery-returns", "Shop delivery and returns policy")} />
      <div className="wrap max-w-3xl pt-4">
        <Breadcrumbs items={[{ href: "/shop", label: "Shop" }, { label: "Delivery & returns" }]} />
        <h1 className="mt-5 text-3xl font-extrabold text-ink sm:text-4xl">Delivery and returns</h1>
        <p className="mt-2 text-muted">These terms apply to everything sold in the Safari Shop. Orders are packed and sent from our store on Thika Road, Nairobi.</p>

        <div className="mt-6 grid gap-4">
          <section className={block}>
            <h2 className={h2}><span className={icon}><Truck className="size-5" /></span>Delivery in Kenya</h2>
            <div className="article-prose mt-3"><ul>
              <li>We deliver anywhere in Kenya.</li>
              <li>Delivery costs <strong>{ksh(SHOP_POLICY.deliveryFee)}</strong> per order. Orders of <strong>{ksh(SHOP_POLICY.freeOver)}</strong> or more ship free.</li>
              <li>Delivery takes {SHOP_POLICY.transitDays[0]} to {SHOP_POLICY.transitDays[1]} days after dispatch.</li>
              <li>The delivery fee is shown at checkout and included in your total.</li>
              <li>If an item is out of stock, we send what is available first and you choose whether to wait for the rest or get your money back for it.</li>
            </ul></div>
          </section>

          <section className={block}>
            <h2 className={h2}><span className={icon}><MapPin className="size-5" /></span>Free pickup</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#3d4d47]">Choose “Pick up free” at checkout and collect from <strong>{SHOP_POLICY.pickup}</strong>.</p>
            <p className="mt-2 text-sm text-muted">Opening hours: {SHOP_POLICY.pickupHours}.</p>
          </section>

          <section className={block}>
            <h2 className={h2}><span className={icon}><RotateCcw className="size-5" /></span>Returns and exchanges</h2>
            <div className="article-prose mt-3"><ul>
              <li>You can return most unused items within <strong>{SHOP_POLICY.returnDays} days</strong> of receiving them.</li>
              <li>Items must be unused, in their original packaging and in a condition we can sell again.</li>
              <li>For a change of mind, you get store credit or a replacement if it is in stock.</li>
              <li>You arrange and pay for sending a return to us, or bring it to the shop on Thika Road. Shipping costs are not credited.</li>
              <li>Credit is issued once we receive and check the item. We let you know by SMS, WhatsApp or email.</li>
            </ul></div>
          </section>

          <section className={block}>
            <h2 className={h2}><span className={icon}><ShieldCheck className="size-5" /></span>Damaged or faulty items</h2>
            <div className="article-prose mt-3"><ul>
              <li>Faulty items are covered for <strong>{SHOP_POLICY.warrantyDays} days</strong> from when you receive them, at no extra cost to you.</li>
              <li>You choose store credit or a replacement (if in stock). We process warranty claims within 7 days of receiving the item.</li>
              <li>If a parcel arrives damaged, refuse it from the courier if you can and contact us straight away.</li>
            </ul></div>
          </section>

          <section className={block}>
            <h2 className={h2}><span className={icon}><WhatsAppIcon className="size-5" /></span>Start a return</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#3d4d47]">Message us on WhatsApp with your order number (it starts with TCK-SHOP) and a photo of the item.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={wa} target="_blank" rel="noopener" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1fa855] px-5 font-bold text-white"><WhatsAppIcon className="size-5" />WhatsApp us</a>
              <Link href="/shop" className="inline-flex h-11 items-center rounded-full px-5 font-bold text-brand-700 ring-1 ring-sand-200">Back to the shop</Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
