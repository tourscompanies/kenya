import Link from "next/link";
import Image from "next/image";
import { requirePerm } from "@/lib/viewer";
import { Package, Plus } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { createClient } from "@/lib/supabase/server";
import { formatKes } from "@/lib/utils";

export default async function AdminShop() {
  await requirePerm("content.manage");
  const supabase = await createClient();
  const { data } = await supabase.from("shop_products").select("id, slug, name, price, sale_price, stock, published, featured, image_url, category:shop_categories(name)").order("sort").order("name");
  const rows = (data ?? []) as unknown as { id: string; slug: string; name: string; price: number; sale_price: number | null; stock: number | null; published: boolean; featured: boolean; image_url: string | null; category: { name: string } | null }[];
  return (
    <>
      <PageTitle title="Shop products" text="Travel gear sold on /shop. Only products marked “Shown in the shop” are public.">
        <Button asChild variant="outline"><Link prefetch={false} href="/admin/shop/orders">Orders</Link></Button>
        <Button asChild><Link prefetch={false} href="/admin/shop/new"><Plus /> Add product</Link></Button>
      </PageTitle>
      <Panel>
        {rows.length ? (
          <ul className="divide-y divide-[#eceef1]">
            {rows.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#f3f6f2] text-[#9db5ad]">
                  {p.image_url ? <Image src={p.image_url} alt="" fill sizes="56px" className="object-cover" /> : <Package className="size-6" />}
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block truncate">{p.name}</strong>
                  <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    {p.category?.name ?? "No category"} · {formatKes(p.sale_price ?? p.price)}{p.sale_price ? ` (was ${formatKes(p.price)})` : ""}
                    {p.stock !== null && <> · {p.stock} in stock</>}
                    {!p.published && <Badge variant="muted">Hidden</Badge>}
                    {p.featured && <Badge>Top pick</Badge>}
                    {p.stock === 0 && <Badge variant="muted">Out of stock</Badge>}
                  </span>
                </span>
                {p.published && <Link prefetch={false} href={`/shop/${p.slug}`} target="_blank" className="hidden text-sm font-semibold text-muted hover:underline sm:inline">View</Link>}
                <Link prefetch={false} href={`/admin/shop/${p.id}`} className="text-sm font-bold text-brand hover:underline">Edit</Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="py-8 text-center">
            <p className="font-bold">No products yet</p>
            <p className="mt-1 text-sm text-muted">Add your first product. Until then the shop shows “opening soon”.</p>
            <Button asChild className="mt-4"><Link prefetch={false} href="/admin/shop/new"><Plus /> Add product</Link></Button>
          </div>
        )}
      </Panel>
    </>
  );
}
