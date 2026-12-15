import Image from "next/image";
import Link from "next/link";
import { Package } from "@/lib/icons";
import { inStock, savePct, unitPrice, type ShopProduct } from "@/lib/shop";
import { formatKes } from "@/lib/utils";
import { AddToCart } from "./cart";

/** Shop product card: photo, name, price (with a real sale price when set) and an add-to-cart button. */
export function ProductCard({ p, priority }: { p: ShopProduct; priority?: boolean }) {
  const pct = savePct(p);
  const available = inStock(p);
  return (
    <article className="@container/card group relative flex h-full min-w-0 flex-col rounded-[22px] bg-white p-2 ring-1 ring-sand-200 transition hover:shadow-[0_18px_40px_-26px_#064a4280]">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-sand">
        {p.image_url ? (
          <Image src={p.image_url} alt={p.name} fill priority={priority} sizes="(max-width:639px) 50vw, (max-width:1279px) 33vw, 280px" className="object-cover transition duration-500 group-hover:scale-105" />
        ) : <span className="absolute inset-0 grid place-items-center text-brand-200"><Package className="size-12" /></span>}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {pct > 0 && <span className="rounded-md bg-accent-500 px-2 py-0.5 text-[11px] font-extrabold text-white">-{pct}%</span>}
          {p.featured && <span className="rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-brand-800">Top pick</span>}
        </div>
        {!available && <span className="absolute inset-x-2 bottom-2 rounded-lg bg-ink/80 py-1 text-center text-xs font-bold text-white">Out of stock</span>}
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3">
        {p.category && <p className="truncate text-[11px] font-bold uppercase tracking-wide text-brand-700">{p.category.name}</p>}
        <h3 className="mt-0.5 line-clamp-2 text-[15px] font-bold leading-snug text-ink">
          <Link href={`/shop/${p.slug}`} className="after:absolute after:inset-0 after:rounded-[22px]">{p.name}</Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="min-w-0 leading-tight">
            {p.sale_price && <del className="block text-xs text-muted">{formatKes(p.price)}</del>}
            <span className="text-[17px] font-extrabold text-ink">{formatKes(unitPrice(p))}</span>
          </p>
          <AddToCart item={{ slug: p.slug, name: p.name, price: unitPrice(p), image: p.image_url }} disabled={!available} />
        </div>
      </div>
    </article>
  );
}
