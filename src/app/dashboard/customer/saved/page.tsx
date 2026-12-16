import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { getAuthUser } from "@/lib/supabase/server";
import { formatKes } from "@/lib/utils";
import { mySaved } from "../data";

export default async function Saved() {
  // The user id comes from the sign-in token (checked locally), so the query starts without waiting for the profile
  const v = (await getAuthUser())!;
  const rows = await mySaved(v.id);
  const items = rows.flatMap((f) => {
    if (f.package) return [{ key: f.id, type: "Tour package", name: f.package.title, href: `/packages/${f.package.slug}`, img: f.package.cover_url, sub: f.package.price_from ? `From ${formatKes(f.package.price_from, f.package.currency)}` : "" }];
    if (f.company) return [{ key: f.id, type: "Company", name: f.company.name, href: `/companies/${f.company.slug}`, img: f.company.logo_url, sub: "" }];
    if (f.hotel) return [{ key: f.id, type: "Hotel", name: f.hotel.name, href: `/hotels/${f.hotel.slug}`, img: f.hotel.cover_url, sub: "" }];
    if (f.vehicle) return [{ key: f.id, type: "Car hire", name: f.vehicle.name, href: `/car-hire/${f.vehicle.slug}`, img: f.vehicle.cover_url, sub: "" }];
    return [];
  });
  return (
    <>
      <PageTitle title="Saved" text="Tours, companies, hotels and cars you tapped the heart on." />
      {items.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((it) => (
            <Link prefetch={false} key={it.key} href={it.href} className="group overflow-hidden rounded-2xl bg-white shadow-[0_2px_6px_#22303e0d] transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative aspect-[16/10] bg-brand-mint">
                {it.img && <Image src={it.img} unoptimized={isPrebuiltImage(it.img)} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />}
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold">{it.type}</span>
              </div>
              <div className="p-4"><strong className="line-clamp-2 group-hover:text-brand">{it.name}</strong>{it.sub && <span className="block text-sm text-muted">{it.sub}</span>}</div>
            </Link>
          ))}
        </div>
      ) : (
        <Panel><p className="py-8 text-center text-sm text-muted">Nothing saved yet. Tap the heart on any tour, company, hotel or car to keep it here.</p></Panel>
      )}
    </>
  );
}
