import { Track } from "@/components/site/track";
import Image from "next/image";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BedDouble, BadgeCheck, Building2, Check, Clock, LogIn, LogOut, MapPin, ShieldCheck, Tag, Users, Wallet } from "@/lib/icons";
import { Gallery } from "@/components/site/gallery";
import { ContactCard } from "@/components/site/contact-card";
import { HotelCard, Stars } from "@/components/site/hotel-card";
import { JumpNav } from "@/components/site/jump-nav";
import { ShareButtons } from "@/components/site/share-buttons";
import { DirectoryMap } from "@/components/site/map";
import { VerifiedTick } from "@/components/site/verified-tick";
import { DirectionsButton, Fact, MobileActionBar, Section, directionsUrl } from "@/components/site/listing-ui";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { HOTEL_SELECT, HOTEL_SELECT_COUNTY } from "@/lib/queries";
import { getBadges } from "@/lib/badges";
import type { Hotel } from "@/lib/types";
import { capacityFrom, formatKes, niceName, siteUrl, canonicalAlt } from "@/lib/utils";
import { toPlain } from "@/lib/rich-text";
import { RichText } from "@/components/editor/rich-text";
import { linkedHtml, loadLinkTargets } from "@/lib/linking";
import { schemaImage } from "@/lib/schema";
import { Breadcrumbs } from "@/components/site/breadcrumbs";

export const revalidate = 120;

const getHotel = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase.from("hotels").select(HOTEL_SELECT).eq("slug", slug).eq("status", "published").eq("company.status", "approved").maybeSingle();
  return data as unknown as Hotel | null;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const h = await getHotel((await params).slug);
  if (!h) return { title: "Property not found" };
  const name = niceName(h.name);
  return {
    title: `${name} — ${h.hotel_type} in ${h.location?.name ?? "Kenya"}`,
    description: h.summary || toPlain(h.description, 155),
    alternates: canonicalAlt(`/hotels/${h.slug}`),
    openGraph: { images: h.cover_url ? [h.cover_url] : undefined },
    robots: h.is_sample ? { index: false } : undefined,
  };
}

export default async function HotelPage({ params }: { params: Promise<{ slug: string }> }) {
  const h = await getHotel((await params).slug);
  if (!h || !h.company) notFound();
  if (h.description || h.summary) void loadLinkTargets(); // Overlap link lookup with related content.
  const supabase = await createClient();
  const name = niceName(h.name);
  const county = h.location?.county;
  const [{ data: pt }, { data: near }, badges] = await Promise.all([
    supabase.rpc("company_coords", { cid: h.company.id }),
    county
      ? supabase.from("hotels").select(HOTEL_SELECT_COUNTY).eq("status", "published").eq("company.status", "approved").eq("location.county.slug", county.slug).neq("id", h.id).order("cover_url", { ascending: true, nullsFirst: false }).limit(3)
      : Promise.resolve({ data: [] }),
    getBadges([h.company.id]),
  ]);
  const point = (pt?.[0] ?? null) as { lat: number | null; lng: number | null } | null;
  const nearby = (near ?? []) as unknown as Hotel[];
  const verified = badges.get(h.company.id)?.verified ?? false;
  const cap = capacityFrom(h.description) ?? capacityFrom(h.summary);
  const where = [h.address, h.location?.name, county && `${county.name} County`].filter(Boolean).join(", ");
  const directions = directionsUrl(name, point?.lat, point?.lng, h.location?.name);
  const pics = [h.cover_url ?? "", ...h.gallery].filter(Boolean);
  const waMessage = `Hello, I'd like to book ${name} (${siteUrl()}/hotels/${h.slug}).\nCheck-in: \nCheck-out: \nGuests: `;
  const sections: [string, string][] = [["overview", "Overview"], ...(h.rooms.length ? [["rooms", "Rooms"] as [string, string]] : []), ...(h.amenities.length ? [["amenities", "Amenities"] as [string, string]] : []), ["location", "Location"], ["good-to-know", "Good to know"]];

  const jsonLd = {
    "@context": "https://schema.org", "@type": h.hotel_type?.toLowerCase() === "hotel" ? "Hotel" : "LodgingBusiness", "@id": `${siteUrl()}/hotels/${h.slug}#property`, name, description: toPlain(h.description, 500) || h.summary || undefined,
    url: `${siteUrl()}/hotels/${h.slug}`, image: schemaImage(h.cover_url), starRating: h.star_rating ? { "@type": "Rating", ratingValue: h.star_rating } : undefined,
    priceRange: h.price_from ? `From ${formatKes(h.price_from, h.currency)} per night` : undefined,
    address: { "@type": "PostalAddress", addressLocality: h.location?.name, addressRegion: county?.name, addressCountry: "KE", streetAddress: h.address ?? undefined },
    geo: point?.lat != null ? { "@type": "GeoCoordinates", latitude: point.lat, longitude: point.lng } : undefined,
    amenityFeature: (h.amenities ?? []).map((a) => ({ "@type": "LocationFeatureSpecification", name: a, value: true })),
  };

  return (
    <div className="bg-[#f6f7f2] pb-24 lg:pb-12">
      {!h.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Track view="hotel_view" hotel={h.id} />

      <div className="wrap pt-6">
        <Breadcrumbs className="mb-4" items={[{ href: "/hotels", label: "Hotels & lodges" }, ...(county ? [{ href: `/hotels/${county.slug}`, label: county.name }] : []), { label: niceName(h.name) }]} />

        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-full bg-brand-mint px-3 py-1 text-xs font-bold text-brand">{h.hotel_type}</span>
              <Stars n={h.star_rating} />
              {h.is_sample && <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-[#b83300]">Sample listing</span>}
            </div>
            <h1 className="mt-2 text-[clamp(30px,4vw,48px)] font-bold leading-[1.08] tracking-[-0.02em]">
              {name}{verified && <VerifiedTick size={28} className="ml-2 -mt-1" />}
            </h1>
            <p className="mt-2 flex items-center gap-1.5 text-[15px] text-[#56645b]"><MapPin className="size-4 shrink-0 text-accent" /> {where || "Kenya"} <a href="#location" className="ml-1 font-semibold text-brand underline-offset-4 hover:underline">Show on map</a></p>
          </div>
          <div className="flex items-center gap-2">
            <ShareButtons url={`${siteUrl()}/hotels/${h.slug}`} title={name} />
            <FavouriteButton kind="hotel" id={h.id} className="border border-line bg-white" />
          </div>
        </header>

        <Gallery images={pics} title={name} />
      </div>

      <JumpNav sections={sections} label="Property sections" className="mt-8 bg-[#f6f7f2]/95" />

      <div className="wrap grid grid-cols-1 gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <Section id="overview" eyebrow="Overview" title={`About ${name}`}>
            <div className="mb-6 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-3">
              <Fact icon={Wallet} label="From" value={h.price_from ? `${formatKes(h.price_from, h.currency)} / night` : null} />
              <Fact icon={BedDouble} label="Rooms" value={cap ? `${cap.rooms} rooms` : h.rooms.length ? `${h.rooms.length} room types` : null} />
              <Fact icon={Users} label="Sleeps" value={cap ? `Up to ${cap.beds} guests` : null} />
              <Fact icon={LogIn} label="Check-in" value={h.check_in} />
              <Fact icon={LogOut} label="Check-out" value={h.check_out} />
              <Fact icon={Building2} label="Listed by" value={<Link href={`/companies/${h.company.slug}`} className="hover:text-brand">{niceName(h.company.name)}</Link>} />
            </div>
            {h.description || h.summary ? (
              <RichText html={await linkedHtml(h.description || h.summary, { self: `/hotels/${h.slug}`, avoid: [name, h.name], exclude: ["/hotels-lodges-in-kenya"], max: 3 })} className="text-[15.5px]" />
            ) : (
              <p className="text-[15px] text-[#56645b]">{name} is a {h.hotel_type.toLowerCase()} in {h.location?.name ?? "Kenya"}. Message the property directly for rates, availability and photos.</p>
            )}
          </Section>

          {h.rooms.length > 0 && (
            <Section id="rooms" eyebrow="Stay" title="Rooms & rates">
              <div className="grid gap-3 md:grid-cols-2">
                {h.rooms.map((r) => (
                  <div key={r.name} className="overflow-hidden rounded-2xl border border-line">
                    {r.photos?.[0] && (
                      <div className="relative aspect-[16/9] bg-brand-mint">
                        <Image src={r.photos[0]} alt={`${r.name} at ${name}`} fill sizes="(max-width:768px) 100vw, 420px" className="object-cover" />
                        {r.photos.length > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">+{r.photos.length - 1} photos</span>}
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand"><BedDouble className="size-5" /></span>
                          <div>
                            <p className="font-bold">{r.name}</p>
                            <p className="text-xs text-muted">{[r.sleeps ? `Sleeps ${r.sleeps}` : "Ask for capacity", r.beds, r.units ? `${r.units} ${r.units === 1 ? "room" : "rooms"}` : null].filter(Boolean).join(" · ")}</p>
                          </div>
                        </div>
                        <p className="text-right text-lg font-bold text-brand">{r.price ? formatKes(r.price, h.currency) : "Ask"}<span className="block text-[11px] font-medium text-muted">per night</span></p>
                      </div>
                      {r.meal_plan && <p className="mt-3 inline-flex rounded-full bg-[#ecfdf3] px-2.5 py-1 text-xs font-semibold text-brand">{r.meal_plan}</p>}
                      {r.description && <p className="mt-2 text-sm leading-relaxed text-[#56645b]">{r.description}</p>}
                      {!!r.amenities?.length && (
                        <ul className="mt-3 flex flex-wrap gap-1.5">
                          {r.amenities.map((a) => <li key={a} className="rounded-full bg-[#f2f5f0] px-2.5 py-1 text-[11.5px] text-[#4f6554]">{a}</li>)}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {h.amenities.length > 0 && (
            <Section id="amenities" eyebrow="Facilities" title="What this place offers">
              <ul className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2 md:grid-cols-3">
                {h.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-3 text-[15px]"><span className="grid size-8 place-items-center rounded-full bg-brand-mint text-brand"><Check className="size-4" /></span>{a}</li>
                ))}
              </ul>
            </Section>
          )}

          <Section id="location" eyebrow="Location" title="Where you’ll be" action={<DirectionsButton href={directions} />}>
            <p className="mb-4 flex items-center gap-2 text-[15px] text-[#46564d]"><MapPin className="size-4 text-accent" /> {where || "Kenya"}</p>
            {point?.lat != null && point.lng != null ? (
              <div className="overflow-hidden rounded-2xl ring-1 ring-line"><DirectoryMap height={340} points={[{ id: h.id, lat: point.lat, lng: point.lng, title: name, subtitle: where }]} /></div>
            ) : (
              <a href={directions} target="_blank" rel="noopener" className="flex h-40 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#e3f4f1,#f5f8f3)] text-sm font-bold text-brand ring-1 ring-line">Open {name} in Google Maps →</a>
            )}
          </Section>

          <Section id="good-to-know" eyebrow="Before you book" title="Good to know">
            <ul className="grid gap-4 sm:grid-cols-2">
              <li className="flex gap-3"><Tag className="mt-0.5 size-5 shrink-0 text-brand" /><span><strong className="block">No booking fees</strong><span className="text-sm text-muted">You book and pay the property directly.</span></span></li>
              <li className="flex gap-3"><Clock className="mt-0.5 size-5 shrink-0 text-brand" /><span><strong className="block">Check-in & check-out</strong><span className="text-sm text-muted">{h.check_in || h.check_out ? `${h.check_in ? `From ${h.check_in}` : ""}${h.check_in && h.check_out ? " · " : ""}${h.check_out ? `Until ${h.check_out}` : ""}` : "Confirm times with the property."}</span></span></li>
              <li className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" /><span><strong className="block">Check the licence</strong><span className="text-sm text-muted">Ask for the TRA licence before paying a deposit.</span></span></li>
              <li className="flex gap-3"><BadgeCheck className="mt-0.5 size-5 shrink-0 text-brand" /><span><strong className="block">Get it in writing</strong><span className="text-sm text-muted">Ask for a written confirmation with dates, rooms and total price.</span></span></li>
            </ul>
          </Section>

          {nearby.length > 0 && (
            <section>
              <div className="mb-4 flex items-end justify-between gap-3">
                <h2 className="text-[22px] font-bold md:text-[26px]">More stays in {county?.name}</h2>
                <Link href={county ? `/hotels/${county.slug}` : "/hotels"} className="text-sm font-bold text-brand hover:underline">View all →</Link>
              </div>
              <div className="phone-grid grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{nearby.map((x) => <HotelCard key={x.id} h={x} />)}</div>
            </section>
          )}
        </div>

        <aside>
          <ContactCard
            priceLabel="per night" price={h.price_from} currency={h.currency} companyId={h.company.id} companyName={h.company.name} isSample={h.is_sample}
            whatsapp={h.whatsapp ?? h.company.whatsapp} phone={h.phone ?? h.company.phone} email={h.email}
            claim={!h.is_sample && !h.company.is_sample && !h.company.owner_id ? { slug: h.company.slug, name } : null}
            about={`${niceName(h.name)} (${siteUrl()}/hotels/${h.slug})`}
            waMessage={waMessage} hotelId={h.id} dateLabel="Check-in date" messagePlaceholder="Check-out date, room type, number of rooms, any special requests…"
          />
        </aside>
      </div>

      {!h.is_sample && <MobileActionBar price={h.price_from ? formatKes(h.price_from, h.currency) : null} priceNote="per night, from" phone={h.phone ?? h.company.phone} whatsapp={h.whatsapp ?? h.company.whatsapp} message={waMessage} />}
    </div>
  );
}

/** Built on first visit, then served from cache (refreshed every 2 minutes or when edited). */
export function generateStaticParams() {
  return [];
}
