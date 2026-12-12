import { Track } from "@/components/site/track";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CarFront, Check, Fuel, MapPin, Settings2, UserRound, Users } from "@/lib/icons";
import { Gallery } from "@/components/site/gallery";
import { ContactCard } from "@/components/site/contact-card";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { VEHICLE_SELECT } from "@/lib/queries";
import type { Vehicle } from "@/lib/types";
import { siteUrl, canonicalAlt } from "@/lib/utils";
import { toPlain } from "@/lib/rich-text";
import { RichText } from "@/components/editor/rich-text";
import { linkedHtml } from "@/lib/linking";
import { JsonLd, abs } from "@/lib/schema";
import { Breadcrumbs } from "@/components/site/breadcrumbs";

export const revalidate = 120;

const getVehicle = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase.from("vehicles").select(VEHICLE_SELECT).eq("slug", slug).eq("status", "published").eq("company.status", "approved").maybeSingle();
  return data as unknown as Vehicle | null;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const v = await getVehicle((await params).slug);
  if (!v) return { title: "Vehicle not found" };
  return {
    title: `${v.name} for Hire in ${v.location?.name ?? "Kenya"}`,
    description: toPlain(v.description, 155) || `${v.vehicle_type} with ${v.seats ?? ""} seats for hire in Kenya.`,
    alternates: canonicalAlt(`/car-hire/${v.slug}`),
    openGraph: { images: v.cover_url ? [v.cover_url] : undefined },
    robots: v.is_sample ? { index: false } : undefined,
  };
}

export default async function VehiclePage({ params }: { params: Promise<{ slug: string }> }) {
  const v = await getVehicle((await params).slug);
  if (!v || !v.company) notFound();
  const specs: [typeof Users, string, string | null][] = [
    [CarFront, "Type", v.vehicle_type],
    [Users, "Seats", v.seats ? String(v.seats) : null],
    [Settings2, "Gearbox", v.transmission],
    [Fuel, "Fuel", v.fuel],
    [UserRound, "Driving", [v.with_driver && "With driver", v.self_drive && "Self-drive"].filter(Boolean).join(" or ") || null],
  ];
  return (
    <div className="bg-cream">
      <JsonLd
        data={{
          "@type": "Car",
          "@id": `${abs(`/car-hire/${v.slug}`)}#vehicle`,
          name: v.name,
          url: abs(`/car-hire/${v.slug}`),
          description: toPlain(v.description, 300) || `${v.vehicle_type} for hire in ${v.location?.name ?? "Kenya"}.`,
          image: [v.cover_url, ...v.gallery].filter(Boolean).slice(0, 6),
          vehicleSeatingCapacity: v.seats ?? undefined,
          vehicleTransmission: v.transmission ?? undefined,
          fuelType: v.fuel ?? undefined,
          bodyType: v.vehicle_type,
          ...(v.daily_rate
            ? {
                offers: {
                  "@type": "Offer",
                  businessFunction: "http://purl.org/goodrelations/v1#LeaseOut",
                  price: v.daily_rate,
                  priceCurrency: v.currency || "KES",
                  priceSpecification: { "@type": "UnitPriceSpecification", price: v.daily_rate, priceCurrency: v.currency || "KES", unitCode: "DAY", referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "DAY" } },
                  availability: "https://schema.org/InStock",
                  areaServed: v.location?.name ?? "Kenya",
                  seller: { "@type": "Organization", name: v.company.name, url: abs(`/companies/${v.company.slug}`) },
                },
              }
            : {}),
        }}
      />
      <Track view="vehicle_view" vehicle={v.id} />
      <div className="wrap pt-6">
        <Breadcrumbs className="mb-4" items={[{ href: "/car-hire", label: "Car hire" }, ...(v.vehicle_type ? [{ label: v.vehicle_type }] : []), { label: v.name }]} />
        <Gallery images={[v.cover_url ?? "", ...v.gallery]} title={v.name} />
      </div>
      <div className="wrap grid gap-8 py-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          <header>
            {v.is_sample && <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-bold text-[#b83300]">Sample listing</span>}
            <div className="mt-2 flex items-start gap-3"><h1 className="text-[clamp(30px,4vw,48px)] font-extrabold">{v.name}</h1><FavouriteButton kind="vehicle" id={v.id} className="mt-2 shrink-0 border border-line" /></div>
            <p className="mt-1 flex items-center gap-1.5 text-muted"><MapPin className="size-4" /> Based in {v.location?.name ?? "Kenya"} · by <Link href={`/companies/${v.company.slug}`} className="font-bold text-ink underline">{v.company.name}</Link></p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {specs.map(([Icon, l, val]) => (
                <div key={l} className="rounded-xl bg-white p-3.5">
                  <Icon className="size-4 text-brand" />
                  <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">{l}</p>
                  <p className="text-sm font-bold">{val || "—"}</p>
                </div>
              ))}
            </div>
          </header>
          {v.description && (
            <section>
              <h2 className="mb-3 text-2xl font-extrabold">About this vehicle</h2>
              <RichText html={await linkedHtml(v.description, { self: `/car-hire/${v.slug}`, avoid: [v.name], exclude: ["/car-hire-transfers-in-kenya"], max: 3 })} />
            </section>
          )}
          {(v.features.length > 0 || v.pop_up_roof) && (
            <section>
              <h2 className="mb-3 text-2xl font-extrabold">Features</h2>
              <ul className="grid gap-3 rounded-2xl bg-white p-6 sm:grid-cols-2 md:grid-cols-3">
                {Array.from(new Set([...(v.pop_up_roof ? ["Pop-up roof for game viewing"] : []), ...v.features])).map((a) => (
                  <li key={a} className="flex items-center gap-2.5 text-sm font-semibold"><span className="grid size-6 place-items-center rounded-full bg-[#e6ebdf] text-brand"><Check className="size-3.5" /></span>{a}</li>
                ))}
              </ul>
            </section>
          )}
          <p className="rounded-xl border border-line bg-white p-4 text-sm text-[#46564d]">Ask the company what the daily rate includes: mileage limits, fuel, the driver’s allowance, insurance excess and park entry for the vehicle.</p>
        </div>
        <aside>
          <ContactCard
            priceLabel="per day" price={v.daily_rate} currency={v.currency} companyId={v.company.id} companyName={v.company.name} isSample={v.is_sample}
            whatsapp={v.company.whatsapp} phone={v.company.phone}
            about={`${v.name} (${siteUrl()}/car-hire/${v.slug})`}
            waMessage={`Hello, I'd like to hire the ${v.name} (${siteUrl()}/car-hire/${v.slug}).\nPick-up date: \nNumber of days: \nWith driver or self-drive: `}
            vehicleId={v.id} dateLabel="Pick-up date" messagePlaceholder="Number of days, pick-up and drop-off places, with driver or self-drive…"
          />
        </aside>
      </div>
    </div>
  );
}

/** Built on first visit, then served from cache (refreshed every 2 minutes or when edited). */
export function generateStaticParams() {
  return [];
}
