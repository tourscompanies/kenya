import Image from "next/image";
import Link from "next/link";
import { Package } from "@/lib/icons";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { inStock, savePct, shopWhatsapp, unitPrice, type ShopProduct } from "@/lib/shop";
import { formatKes, siteUrl } from "@/lib/utils";
import { AddToCart, BuyNow } from "./cart";

/*
 * Shop product card copied from the Magies storefront (ProductCard + .shop-card styles), in our colours:
 * teal frame around the card and the photo (orange on hover), angled ribbon top-left, round discount badge
 * top-right, centred category, name, underlined price and stock line, then Buy now, cart and WhatsApp buttons.
 */
export function ProductCard({ p, priority }: { p: ShopProduct; priority?: boolean }) {
  const pct = savePct(p);
  const available = inStock(p);
  const price = unitPrice(p);
  const href = `/shop/${p.slug}`;
  const item = { slug: p.slug, name: p.name, price, image: p.image_url };
  const wa = `https://wa.me/${shopWhatsapp()}?text=${encodeURIComponent(`Hello, I would like to order ${p.name} (${formatKes(price)}).\n${siteUrl()}${href}`)}`;
  const ribbon = p.featured ? { text: "Top pick", cls: "bg-[#06463f]" } : pct > 0 ? { text: "Sale", cls: "bg-accent-500" } : null;
  return (
    <article className="group flex h-full min-w-0 flex-col gap-1 rounded-[24px] border-[2.5px] border-brand-600 bg-white p-2.5 transition-colors hover:border-accent-500 max-sm:rounded-[18px] max-sm:border-2 max-sm:p-1.5">
      <Link href={href} aria-label={`View ${p.name}`}
        className="relative block aspect-square overflow-hidden rounded-[18px] border-[2.5px] border-brand-600 bg-[#f3f6f6] transition-colors group-hover:border-accent-500 max-sm:rounded-[13px] max-sm:border-2">
        {ribbon && (
          <span className={`absolute left-2.5 top-2.5 z-[3] rounded-l-md py-1.5 pl-3 pr-5 text-[12px] font-extrabold uppercase tracking-[0.06em] text-white shadow-[0_4px_10px_#06463f33] [clip-path:polygon(0_0,100%_0,88%_100%,0_100%)] max-sm:left-1.5 max-sm:top-1.5 max-sm:py-1 max-sm:pl-2 max-sm:pr-4 max-sm:text-[10px] ${ribbon.cls}`}>{ribbon.text}</span>
        )}
        {pct > 0 && (
          <span className="absolute right-2.5 top-2.5 z-[3] grid size-12 place-items-center rounded-full bg-accent-500 text-[13px] font-extrabold text-white shadow-[0_0_0_3px_#ffffffcc] max-sm:right-1.5 max-sm:top-1.5 max-sm:size-10 max-sm:text-[11px]">−{pct}%</span>
        )}
        {p.image_url ? (
          <Image src={p.image_url} alt={p.name} fill priority={priority} sizes="(max-width:639px) 48vw, (max-width:1023px) 32vw, 300px" className="object-cover transition duration-300 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-center text-xs text-[#8ba3a6]"><span><Package className="mx-auto mb-1 size-10" />Photo coming soon</span></span>
        )}
        {!available && <span className="absolute inset-x-2 bottom-2 z-[3] rounded-lg bg-ink/80 py-1 text-center text-xs font-bold text-white">Out of stock</span>}
      </Link>

      <div className="flex flex-1 flex-col items-center gap-2 px-1.5 pb-1.5 pt-3 text-center max-sm:gap-1.5 max-sm:px-0.5 max-sm:pt-2">
        {p.category && <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-brand-600 max-sm:text-[10px]">{p.category.name}</span>}
        <h3 className="text-lg font-bold leading-[1.3] max-sm:text-[14px]">
          <Link href={href} className="line-clamp-3 text-brand-700 hover:text-[#066659]">{p.name}</Link>
        </h3>
        <p className="flex flex-wrap items-baseline justify-center gap-x-2">
          {p.sale_price && <del className="text-sm font-bold text-[#7b8589] max-sm:text-xs">{formatKes(p.price)}</del>}
          <strong className="text-[19px] font-extrabold text-brand-600 underline decoration-2 underline-offset-4 max-sm:text-base">{formatKes(price)}</strong>
        </p>
        <p className={`flex items-center justify-center gap-1.5 text-[12.5px] font-semibold ${available ? "text-[#17763d]" : "text-[#06463f]"}`}>
          <span className={`size-2 rounded-full ${available ? "bg-[#1aa35a]" : "bg-brand-600"}`} />{available ? "In stock" : "Ask for availability"}
        </p>
        <div className="mt-auto flex w-full gap-1.5 pt-1 max-sm:gap-1">
          {available ? (
            <BuyNow item={item} className="h-[42px] min-w-0 flex-1 rounded-[9px] bg-brand-600 px-2 text-[13px] font-extrabold shadow-none transition-colors hover:bg-accent-500 group-hover:bg-accent-500 group-focus-within:bg-accent-500 whitespace-nowrap max-sm:h-[36px] max-sm:px-1 max-sm:text-[11.5px]" />
          ) : (
            <a href={wa} target="_blank" rel="noopener" className="flex h-[42px] min-w-0 flex-1 items-center justify-center rounded-[9px] bg-brand-600 px-2 text-[13px] font-extrabold text-white hover:bg-accent-500 whitespace-nowrap max-sm:h-[36px] max-sm:px-1 max-sm:text-[11.5px]"><span className="sm:hidden">Ask us</span><span className="max-sm:hidden">Ask on WhatsApp</span></a>
          )}
          <AddToCart item={item} disabled={!available} className="size-[42px] rounded-[9px] max-sm:size-[36px]" />
          <a href={wa} target="_blank" rel="noopener" aria-label={`Order ${p.name} on WhatsApp`}
            className="grid size-[42px] shrink-0 place-items-center rounded-[9px] bg-[#1fa855] text-white transition-colors hover:bg-[#178a45] max-sm:size-[36px]"><WhatsAppIcon className="size-[22px] max-sm:size-5" /></a>
        </div>
      </div>
    </article>
  );
}
