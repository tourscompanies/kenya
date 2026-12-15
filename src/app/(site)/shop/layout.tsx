import Link from "next/link";
import { Search, ShoppingBag } from "@/lib/icons";
import { CartLink } from "@/components/shop/cart";

/** Shop bar on every shop page: name, product search and the cart with its item count. */
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="sticky top-[var(--site-header-height)] z-20 border-b border-sand-200 bg-white/95 backdrop-blur">
        <div className="wrap flex h-16 items-center gap-3">
          <Link href="/shop" className="flex shrink-0 items-center gap-2 font-extrabold text-ink">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white"><ShoppingBag className="size-5" /></span>
            <span className="hidden sm:inline">Safari Shop</span>
          </Link>
          <form action="/shop" className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input name="q" type="search" placeholder="Search travel gear" aria-label="Search the shop"
              className="h-11 w-full rounded-full border border-sand-200 bg-sand/50 pl-10 pr-4 text-[15px] outline-none focus:border-brand-500 focus:bg-white" />
          </form>
          <CartLink />
        </div>
      </div>
      {children}
    </>
  );
}
