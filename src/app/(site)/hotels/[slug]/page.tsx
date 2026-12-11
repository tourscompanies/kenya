import { Track } from "@/components/site/track";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BedDouble, Check, Clock, MapPin, Users } from "lucide-react";
import { Gallery } from "@/components/site/gallery";
import { ContactCard } from "@/components/site/contact-card";
import { Stars } from "@/components/site/hotel-card";
import { createClient } from "@/lib/supabase/server";
import { HOTEL_SELECT } from "@/lib/queries";
import type { Hotel } from "@/lib/types";
import { formatKes, siteUrl } from "@/lib/utils";
import { hotelImage } from "@/lib/fallback-images";
import { toPlain } from "@/lib/rich-text";
import { RichText } from "@/components/editor/rich-text";

const getHotel = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase.from("hotels").select(HOTEL_SELECT).eq("slug", slug).eq("status", "published").eq("company.status", "approved").maybeSingle();
  return data as unknown as Hotel | null;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const h = await getHotel((await params).slug);
  if (!h) return { title: "Property not found" };
  return {
    title: `${h.name} — ${h.hotel_type} in ${h.location?.name ?? "Kenya"}`,
    description: h.summary || toPlain(h.description, 155),
    alternates: { canonical: `/hotels/${h.slug}` },
    openGraph: { images: h.cover_url ? [h.cover_url] : undefined },
    robots: h.is_sample ? { index: false } : undefined,
  };
}

export default async function HotelPage({ params }: { params: Promise<{ slug: string }> }) {
  const h = await getHotel((await params).slug);
  if (!h || !h.company) notFound();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "LodgingBusiness", name: h.name, description: toPlain(h.description, 500) || h.summary || undefined,
    url: `${siteUrl()}/hotels/${h.slug}`, image: h.cover_url ?? undefined, starRating: h.star_rating ? { "@type": "Rating", ratingValue: h.star_rating } : undefined,
    priceRange: h.price_from ? `From ${formatKes(h.price_from, h.currency)} per night` : undefined,
    address: { "@type": "PostalAddress", addressLocality: h.location?.name, addressRegion: h.location?.county?.name, addressCountry: "KE", streetAddress: h.address ?? undefined },
    amenityFeature: h.amenities.map((a) => ({ "@type": "LocationFeatureSpecification", name: a, value: true })),
  };
  return (
    <div className="bg-cream">
      {!h.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Track view="hotel_view" hotel={h.id} />
      <div className="wrap pt-6">
        <nav className="mb-4 text-xs text-muted" aria-label="Breadcrumb">
          <Link href="/hotels" className="hover:underline">Hotels & lodges</Link>
          {h.location?.county && <> / <Link href={`/hotels?county=${h.location.county.slug}`} className="hover:underline">{h.location.county.name}</Link></>}
        </nav>
        <Gallery images={h.cover_url || h.gallery.length ? [h.cover_url ?? "", ...h.gallery] : [hotelImage(h.hotel_type, h.slug, 1600)]} title={h.name} />
      </div>
      <div className="wrap grid gap-8 py-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          <header>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-md bg-brand-mint px-2 py-0.5 text-xs font-bold text-brand">{h.hotel_type}</span>
              <Stars n={h.star_rating} />
              {h.is_sample && <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-bold text-[#a51b21]">Sample listing</span>}
            </div>
            <div className="mt-2 flex items-start gap-3"><h1 className="text-[clamp(30px,4vw,48px)] font-extrabold">{h.name}</h1><FavouriteButton kind="hotel" id={h.id} className="mt-2 shrink-0 border border-line" /></div>
            <p className="mt-1 flex items-center gap-1.5 text-muted"><MapPin className="size-4" /> {[h.address, h.location?.name, h.location?.county && `${h.location.county.name} County`].filter(Boolean).join(", ")}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[[Clock, "Check-in", h.check_in], [Clock, "Check-out", h.check_out], [BedDouble, "Room types", String(h.rooms.length || "—")], [Users, "Listed by", h.company.name.split(" —")[0]]].map(([I, l, v]) => {
                const Icon = I as typeof Clock;
                return (
                  <div key={l as string} className="rounded-xl bg-white p-3.5">
                    <Icon className="size-4 text-brand" />
                    <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">{l as string}</p>
                    <p className="text-sm font-bold">{(v as string) || "—"}</p>
                  </div>
                );
              })}
            </div>
          </header>
          {(h.description || h.summary) && (
            <section>
              <h2 className="mb-3 text-2xl font-extrabold">Overview</h2>
              <RichText html={h.description || h.summary} />
            </section>
          )}
          {h.rooms.length > 0 && (
            <section>
              <h2 className="mb-3 text-2xl font-extrabold">Rooms & rates</h2>
              <div className="overflow-hidden rounded-2xl bg-white">
                <table className="w-full text-sm">
                  <thead className="bg-[#f6f7f2] text-left text-xs uppercase tracking-wider text-muted"><tr><th className="p-4">Room</th><th className="p-4">Sleeps</th><th className="p-4 text-right">Per night</th></tr></thead>
                  <tbody>
                    {h.rooms.map((r) => (
                      <tr key={r.name} className="border-t border-line"><td className="p-4 font-bold">{r.name}</td><td className="p-4">{r.sleeps ?? "—"}</td><td className="p-4 text-right font-bold text-brand">{formatKes(r.price, h.currency)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {h.amenities.length > 0 && (
            <section>
              <h2 className="mb-3 text-2xl font-extrabold">Amenities</h2>
              <ul className="grid gap-3 rounded-2xl bg-white p-6 sm:grid-cols-2 md:grid-cols-3">
                {h.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-2.5 text-sm font-semibold"><span className="grid size-6 place-items-center rounded-full bg-[#e6ebdf] text-brand"><Check className="size-3.5" /></span>{a}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside>
          <ContactCard
            priceLabel="per night" price={h.price_from} currency={h.currency} companyId={h.company.id} companyName={h.company.name} isSample={h.is_sample}
            whatsapp={h.whatsapp ?? h.company.whatsapp} phone={h.phone ?? h.company.phone} email={h.email}
            claim={!h.is_sample && !h.company.is_sample && !h.company.owner_id ? { slug: h.company.slug, name: h.name } : null}
            waMessage={`Hello, I'd like to book ${h.name} (${siteUrl()}/hotels/${h.slug}).\nCheck-in: \nCheck-out: \nGuests: `}
            hotelId={h.id} dateLabel="Check-in date" messagePlaceholder="Check-out date, room type, number of rooms, any special requests…"
          />
        </aside>
      </div>
    </div>
  );
}
