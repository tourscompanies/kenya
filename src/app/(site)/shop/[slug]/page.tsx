import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Lock, ShieldCheck, Truck } from "@/lib/icons";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { AddToCart, BuyNow } from "@/components/shop/cart";
import { ProductCard } from "@/components/shop/product-card";
import { ProductGallery } from "@/components/shop/product-gallery";
import { RichText } from "@/components/editor/rich-text";
import { JsonLd, SITE_NAME, abs, schemaImage } from "@/lib/schema";
import { SHOP_POLICY, descriptionBlocks, inStock, loadShopProduct, loadShopProducts, savePct, shopWhatsapp, unitPrice } from "@/lib/shop";
import { formatKes, siteUrl } from "@/lib/utils";

export const revalidate = 120;
type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await loadShopProduct((await params).slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const title = p.meta_title || `${p.name} Price in Kenya`;
  const description = p.meta_description || `${p.short_description ?? p.name}. ${formatKes(unitPrice(p))}. Order on WhatsApp or pay with M-Pesa or card.`.slice(0, 165);
  return {
    title, description, alternates: { canonical: `/shop/${p.slug}` },
    openGraph: { title, description, url: `/shop/${p.slug}`, images: p.image_url ? [{ url: p.image_url }] : undefined },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const p = await loadShopProduct((await params).slug);
  if (!p) notFound();
  const all = await loadShopProducts();
  const related = [...all.filter((x) => x.id !== p.id && x.category_id && x.category_id === p.category_id), ...all.filter((x) => x.id !== p.id && x.category_id !== p.category_id)].slice(0, 4);
  const price = unitPrice(p);
  const pct = savePct(p);
  const available = inStock(p);
  const images = [p.image_url, ...(p.gallery ?? [])].filter((x): x is string => Boolean(x)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 10);
  const specs = Object.entries(p.specs ?? {}).filter(([k, v]) => k && v);
  // Descriptions saved by the admin editor are HTML; older ones are plain text with "## " and "- " lines.
  const isHtml = /^\s*<(p|h[1-6]|ul|ol|table|div)\b/i.test(p.description ?? "");
  const blocks = isHtml ? [{ kind: "p" as const, text: "" }] : descriptionBlocks(p.description);
  const item = { slug: p.slug, name: p.name, price, image: p.image_url };
  const wa = `https://wa.me/${shopWhatsapp()}?text=${encodeURIComponent(`Hello, I would like to order ${p.name} (${formatKes(price)}).\n${siteUrl()}/shop/${p.slug}`)}`;
  const crumbs = [{ href: "/shop", label: "Shop" }, ...(p.category ? [{ href: `/shop?category=${p.category.slug}`, label: p.category.name }] : []), { label: p.name }];

  // FAQ answers written in the description (h3 question + paragraph answer) also go out as FAQPage data.
  const strip = (t: string) => t.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim();
  const faqHtml = isHtml ? (p.description ?? "").split(/<h2[^>]*>\s*Frequently asked questions\s*<\/h2>/i)[1]?.split(/<h2/i)[0] ?? "" : "";
  const faqs = [...faqHtml.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => ({ q: strip(m[1]), a: strip(m[2]) })).filter((f) => f.q && f.a);
  const faqLd = faqs.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } : null;

  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, url: abs(`/shop/${p.slug}`),
    image: images.map((x) => schemaImage(x)).filter(Boolean),
    description: (p.short_description || (p.description ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || p.name).slice(0, 500),
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.category ? { category: p.category.name } : {}),
    offers: {
      "@type": "Offer", url: abs(`/shop/${p.slug}`), priceCurrency: "KES", price,
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition", seller: { "@type": "Organization", name: SITE_NAME },
      ...(p.sale_price ? { priceSpecification: { "@type": "UnitPriceSpecification", priceType: "https://schema.org/StrikethroughPrice", price: p.price, priceCurrency: "KES" } } : {}),
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: price >= SHOP_POLICY.freeOver ? 0 : SHOP_POLICY.deliveryFee, currency: "KES" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "KE" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: SHOP_POLICY.transitDays[0], maxValue: SHOP_POLICY.transitDays[1], unitCode: "DAY" },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy", applicableCountry: "KE",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: SHOP_POLICY.returnDays,
        returnMethod: ["https://schema.org/ReturnInStore", "https://schema.org/ReturnByMail"],
        returnFees: "https://schema.org/ReturnShippingFees", refundType: "https://schema.org/StoreCreditRefund",
      },
    },
  };

  return (
    <main className="bg-[#f6f8f6] pb-28 lg:pb-16" data-bottom-cta>
      <JsonLd data={faqLd ? [ld, faqLd] : ld} />
      <div className="wrap pt-4"><Breadcrumbs items={crumbs} /></div>

      <section className="wrap mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10">
        <ProductGallery images={images} name={p.name} />
        <div className="lg:pt-2">
          <div className="flex flex-wrap items-center gap-2">
            {p.category && <Link href={`/shop?category=${p.category.slug}`} className="rounded-full bg-brand-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-brand-700">{p.category.name}</Link>}
            {p.brand && <span className="text-sm font-semibold text-muted">by {p.brand}</span>}
          </div>
          <h1 className="mt-3 text-[28px] font-extrabold leading-tight text-ink sm:text-4xl">{p.name}</h1>
          {p.short_description && <p className="mt-3 text-[15px] leading-relaxed text-[#46564f] sm:text-base">{p.short_description}</p>}

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <span className="text-[34px] font-extrabold leading-none text-ink">{formatKes(price)}</span>
            {p.sale_price && <del className="pb-1 text-lg text-muted">{formatKes(p.price)}</del>}
            {pct > 0 && <span className="mb-1 rounded-md bg-accent-500 px-2 py-0.5 text-xs font-extrabold text-white">Save {pct}%</span>}
          </div>
          <p className={`mt-3 inline-flex items-center gap-1.5 text-sm font-bold ${available ? "text-brand-700" : "text-accent-600"}`}>
            <span className={`size-2 rounded-full ${available ? "bg-brand-500" : "bg-accent-500"}`} />
            {!available ? "Out of stock" : p.stock !== null && p.stock <= 5 ? `Only ${p.stock} left` : "In stock"}
          </p>

          <div className="mt-6 hidden gap-3 sm:grid sm:grid-cols-2">
            <AddToCart full item={item} disabled={!available} />
            <BuyNow item={item} disabled={!available} />
            <a href={wa} target="_blank" rel="noopener" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1fa855] font-bold text-white hover:bg-[#178a45] sm:col-span-2">
              <WhatsAppIcon className="size-5" />Order on WhatsApp
            </a>
          </div>

          <ul className="mt-6 grid gap-2.5 rounded-2xl bg-white p-4 text-sm ring-1 ring-sand-200">
            {[[Truck, `Delivery anywhere in Kenya in 1 to 3 days: KSh ${SHOP_POLICY.deliveryFee}, free over KSh 10,000. Free pickup on Thika Road`], [ShieldCheck, `${SHOP_POLICY.returnDays}-day returns on unused items, ${SHOP_POLICY.warrantyDays}-day cover on faults`], [Lock, "Pay with M-Pesa or card through Paystack, or order on WhatsApp"]].map(([Icon, t]) => {
              const I = Icon as typeof Truck;
              return <li key={t as string} className="flex items-start gap-2.5 text-[#46564f]"><I className="mt-0.5 size-4 shrink-0 text-brand-600" />{t as string}</li>;
            })}
            <li><Link href="/shop/delivery-returns" className="text-sm font-bold text-brand-700 hover:underline">Delivery and returns policy</Link></li>
          </ul>

          {p.features?.length > 0 && (
            <div className="mt-6">
              <h2 className="text-lg font-extrabold text-ink">Key features</h2>
              <ul className="mt-3 grid gap-2">
                {p.features.map((f) => <li key={f} className="flex gap-2.5 text-[15px] text-[#3d4d47]"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-600 text-white"><Check className="size-3" /></span>{f}</li>)}
              </ul>
            </div>
          )}
        </div>
      </section>

      {(blocks.length > 0 || specs.length > 0) && (
        <section className="wrap mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {blocks.length > 0 && (
            <div className="rounded-[28px] bg-white p-5 ring-1 ring-sand-200 sm:p-8">
              <h2 className="text-xl font-extrabold text-ink">About this product</h2>
              {isHtml ? <RichText html={p.description} className="mt-3" /> : (
                <div className="article-prose mt-3">
                  {blocks.map((b, i) => b.kind === "p" ? <p key={i}>{b.text}</p> : b.kind === "h" ? <h3 key={i}>{b.text}</h3> : <ul key={i}>{b.items.map((x) => <li key={x}>{x}</li>)}</ul>)}
                </div>
              )}
            </div>
          )}
          {specs.length > 0 && (
            <div className="self-start rounded-[28px] bg-white p-5 ring-1 ring-sand-200 sm:p-8">
              <h2 className="text-xl font-extrabold text-ink">Specifications</h2>
              <dl className="mt-3 divide-y divide-sand-200">
                {specs.map(([k, v]) => <div key={k} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3 py-2.5 text-sm"><dt className="font-semibold text-muted">{k}</dt><dd className="font-bold text-ink">{v}</dd></div>)}
              </dl>
            </div>
          )}
        </section>
      )}

      {related.length > 0 && (
        <section className="wrap mt-12">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-ink">You may also need</h2>
            <Link href="/shop" className="text-sm font-bold text-brand-700 hover:underline">All products</Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}

      {/* Phone: sticky buy bar in place of the bottom menu */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand-200 bg-white px-3 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_#0b2a1c14] sm:hidden">
        <div className="flex items-center gap-2">
          <a href={wa} target="_blank" rel="noopener" aria-label="Order on WhatsApp" className="grid size-12 shrink-0 place-items-center rounded-full bg-[#1fa855] text-white"><WhatsAppIcon className="size-5" /></a>
          <AddToCart item={item} disabled={!available} className="size-12" />
          <BuyNow item={item} disabled={!available} className="flex-1" />
        </div>
      </div>
    </main>
  );
}
