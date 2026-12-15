import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import Link from "next/link";
import { Lock, Package, SearchX, ShieldCheck, ShoppingBag, Truck } from "@/lib/icons";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { ProductCard } from "@/components/shop/product-card";
import { JsonLd, itemListLd, webPageLd } from "@/lib/schema";
import { loadShopCategories, loadShopProducts, unitPrice } from "@/lib/shop";
import { cn } from "@/lib/utils";

type SP = Promise<Record<string, string | undefined>>;
const SORTS: [string, string][] = [["", "Recommended"], ["new", "Newest"], ["low", "Price: low to high"], ["high", "Price: high to low"]];

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const cats = await loadShopCategories();
  const cat = cats.find((c) => c.slug === sp.category);
  const title = cat ? `${cat.name}: Safari Gear Shop Kenya` : "Safari Shop: Travel Gear for Kenya Safaris";
  const description = cat?.description?.slice(0, 160) || "Buy safari and travel gear in Kenya: bags, binoculars, clothing and trip essentials. Order on WhatsApp or pay with M-Pesa or card.";
  const filtered = Boolean(sp.q || sp.sort || sp.page);
  return {
    title, description,
    alternates: { canonical: cat ? `/shop?category=${cat.slug}` : "/shop" },
    robots: filtered ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: "/shop" },
  };
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [cats, all] = await Promise.all([loadShopCategories(), loadShopProducts()]);
  const cat = cats.find((c) => c.slug === sp.category) ?? null;
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 80);
  let items = all.filter((p) => (!cat || p.category_id === cat.id) && (!q || `${p.name} ${p.brand ?? ""} ${p.short_description ?? ""} ${p.category?.name ?? ""}`.toLowerCase().includes(q)));
  if (sp.sort === "low") items = [...items].sort((a, b) => unitPrice(a) - unitPrice(b));
  else if (sp.sort === "high") items = [...items].sort((a, b) => unitPrice(b) - unitPrice(a));
  else if (sp.sort === "new") items = [...items].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const counts = new Map<string, number>();
  for (const p of all) if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);

  const link = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const next = { category: sp.category, q: sp.q, sort: sp.sort, ...patch };
    for (const [k, v] of Object.entries(next)) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/shop?${s}` : "/shop";
  };
  const chip = (href: string, label: string, on: boolean, count?: number) => (
    <Link key={href + label} href={href} scroll={false} aria-current={on ? "page" : undefined}
      className={cn("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition", on ? "bg-brand-700 text-white" : "bg-white text-ink ring-1 ring-sand-200 hover:ring-brand-400")}>
      {label}{count !== undefined && <span className={cn("text-xs", on ? "text-white/75" : "text-muted")}>{count}</span>}
    </Link>
  );

  return (
    <main className="bg-[#f6f8f6] pb-16">
      <JsonLd data={[webPageLd("CollectionPage", "/shop", cat ? cat.name : "Safari Shop"), itemListLd(cat?.name ?? "Safari Shop", items.slice(0, 30).map((p) => ({ url: `/shop/${p.slug}`, name: p.name, image: p.image_url })))]} />

      <section className="relative overflow-hidden bg-[#06463f] text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-accent-500/25 blur-3xl" />
        <div className="wrap relative pb-9 pt-5 sm:pb-12">
          <Breadcrumbs tone="dark" items={cat ? [{ href: "/shop", label: "Shop" }, { label: cat.name }] : [{ label: "Shop" }]} />
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.18em] text-[#9fe3d2]">Safari Shop</p>
          <h1 className="mt-2 max-w-2xl text-[32px] font-extrabold leading-[1.08] sm:text-5xl">{cat ? cat.name : "Travel gear for your Kenya safari"}</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/80 sm:text-lg">
            {cat?.description || "Bags, optics, clothing and trip essentials, picked for game drives, beach days and long road trips."}
          </p>
          <ul className="mt-6 flex flex-wrap gap-2 text-[13px] font-semibold">
            {[[WhatsAppIcon, "Order on WhatsApp"], [Lock, "M-Pesa or card via Paystack"], [Truck, "Free delivery over KSh 10,000"]].map(([Icon, t]) => {
              const I = Icon as typeof Truck;
              return <li key={t as string} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15"><I className="size-4 text-[#9fe3d2]" />{t as string}</li>;
            })}
          </ul>
        </div>
      </section>

      <div className="wrap pt-5">
        {cats.length > 0 && (
          <nav aria-label="Shop categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {chip(link({ category: undefined, page: undefined }), "All", !cat, all.length)}
            {cats.map((c) => chip(link({ category: c.slug }), c.name, cat?.id === c.id, counts.get(c.id) ?? 0))}
          </nav>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-muted">
            {items.length} {items.length === 1 ? "product" : "products"}{q && <> for “<span className="text-ink">{sp.q}</span>”</>}
            {q && <Link href={link({ q: undefined })} className="ml-2 font-bold text-brand-700 underline">Clear</Link>}
          </p>
          <form action="/shop" className="flex items-center gap-2">
            {sp.category && <input type="hidden" name="category" value={sp.category} />}
            {sp.q && <input type="hidden" name="q" value={sp.q} />}
            <label htmlFor="shop-sort" className="text-sm font-semibold text-muted">Sort</label>
            <select id="shop-sort" name="sort" defaultValue={sp.sort ?? ""} className="h-10 rounded-full border border-sand-200 bg-white px-3 text-sm font-semibold">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <button className="h-10 rounded-full bg-ink px-4 text-sm font-bold text-white">Go</button>
          </form>
        </div>

        {items.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {items.map((p, i) => <ProductCard key={p.id} p={p} priority={i < 4} />)}
          </div>
        ) : all.length === 0 ? (
          <div className="mt-6 rounded-[28px] bg-white p-8 text-center ring-1 ring-sand-200 sm:p-14">
            <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-50 text-brand-700"><ShoppingBag className="size-8" /></span>
            <h2 className="mt-4 text-2xl font-extrabold text-ink">The shop is opening soon</h2>
            <p className="mx-auto mt-2 max-w-md text-muted">We are stocking safari gear right now. Looking for something specific? Ask us and we will tell you when it lands.</p>
            <Link href="/contact-us" className="mt-5 inline-flex h-11 items-center rounded-full bg-brand-600 px-6 font-bold text-white hover:bg-brand-700">Ask about an item</Link>
          </div>
        ) : (
          <div className="mt-6 rounded-[28px] bg-white p-8 text-center ring-1 ring-sand-200">
            <SearchX className="mx-auto size-10 text-brand-600" />
            <h2 className="mt-3 text-xl font-extrabold text-ink">Nothing matches that</h2>
            <p className="mt-1 text-muted">Try another word or browse all products.</p>
            <Link href="/shop" className="mt-4 inline-flex h-11 items-center rounded-full bg-brand-600 px-6 font-bold text-white">See all products</Link>
          </div>
        )}

        <section className="mt-12 grid gap-3 sm:grid-cols-3">
          {[
            [WhatsAppIcon, "Order on WhatsApp", "Send your cart to our team and we confirm stock, delivery and the total with you."],
            [ShieldCheck, "Pay securely", "Pay with M-Pesa or card through Paystack. We never see your card details."],
            [Package, "Delivery or free pickup", "KSh 400 anywhere in Kenya in 1 to 3 days, free over KSh 10,000. Free pickup at Mountain Mall, Thika Road."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Truck;
            return (
              <div key={t as string} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-sand-200">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><I className="size-5" /></span>
                <div><h2 className="font-bold text-ink">{t as string}</h2><p className="mt-0.5 text-sm leading-relaxed text-muted">{d as string}</p></div>
              </div>
            );
          })}
        </section>
        <p className="mt-4 text-center text-sm text-muted"><Link href="/shop/delivery-returns" className="font-bold text-brand-700 hover:underline">Delivery and returns policy</Link></p>
      </div>
    </main>
  );
}
