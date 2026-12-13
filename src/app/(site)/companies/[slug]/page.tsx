import { Track } from "@/components/site/track";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BadgeCheck, BedDouble, Building2, Clock, Compass, Globe, Mail, MapPin, MessageCircle, Phone, ShieldAlert, ShieldCheck } from "@/lib/icons";
import { DAYS, DAY_NAMES } from "@/lib/get-listed";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/site/icons";
import { PackageCard } from "@/components/site/package-card";
import { DirectoryMap } from "@/components/site/map";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { CallWhatsApp } from "@/components/site/call-whatsapp";
import { ClaimCard } from "@/components/site/claim-card";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import type { CompanyResult, Hotel, PackageResult } from "@/lib/types";
import { formatDate, niceName, siteUrl, categoryHref, whatsappFor, canonicalAlt } from "@/lib/utils";
import { toPlain } from "@/lib/rich-text";
import { RichText } from "@/components/editor/rich-text";
import { InitialsCover } from "@/components/site/initials-cover";
import { PlanBadge, VerifiedTick } from "@/components/site/verified-tick";
import { JumpNav } from "@/components/site/jump-nav";
import { HotelCard } from "@/components/site/hotel-card";
import { CompanyCard } from "@/components/site/company-card";
import { DirectionsButton, Fact, MobileActionBar, Section, directionsUrl } from "@/components/site/listing-ui";
import { HOTEL_SELECT } from "@/lib/queries";
import { getBadges } from "@/lib/badges";
import { CustomBadge } from "@/components/site/custom-badge";
import { schemaImage, websiteId } from "@/lib/schema";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { linkedHtml } from "@/lib/linking";
import { SocialIcon, SOCIAL_NETWORKS } from "@/components/site/social-icon";

export const revalidate = 120;

const getCompany = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("companies")
    .select("*, category:categories(name, slug, icon), location:locations(name, slug, county)")
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  return data;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await getCompany((await params).slug);
  if (!c) return { title: "Company not found" };
  const where = c.location?.name ? ` in ${c.location.name}` : "";
  return {
    title: `${niceName(c.name)} — ${c.category?.name ?? "Tour company"}${where}`,
    description: c.tagline || toPlain(c.description, 155) || `${niceName(c.name)} — ${c.category?.name ?? "Tourism business"}${where}. View the business profile and contact details.`,
    alternates: canonicalAlt(`/companies/${c.slug}`),
    openGraph: { images: c.cover_url ? [c.cover_url] : undefined },
    robots: c.is_sample ? { index: false } : undefined,
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getCompany(slug);
  if (!c) notFound();

  const supabase = await createClient();
  const selectedIds: number[] = c.category_ids ?? (c.category_id ? [c.category_id] : []);
  const { data: categoryRows } = selectedIds.length ? await supabase.from("categories").select("id, name, slug").in("id", selectedIds) : { data: [] };
  const assignedCategories = selectedIds.flatMap((id) => (categoryRows ?? []).filter((cat) => cat.id === id));
  // One round trip for everything that only needs the company
  const [{ data: pk }, { data: pt }, { data: lvl }, own, { data: hotelRows }, { data: similarRows }] = await Promise.all([
    supabase.rpc("search_packages", { company: c.slug, lim: 50 }),
    supabase.rpc("company_coords", { cid: c.id }),
    supabase.rpc("plan_level", { cid: c.id }),
    getBadges([c.id]),
    supabase.from("hotels").select(HOTEL_SELECT).eq("company_id", c.id).eq("status", "published").limit(6),
    selectedIds.length
      ? supabase.from("companies").select("id, slug, name, tagline, description, logo_url, cover_url, services, destinations, licence_verified, featured, is_sample, category:categories(name, slug), location:locations(name, slug)").eq("status", "approved").overlaps("category_ids", selectedIds).neq("id", c.id).not("cover_url", "is", null).limit(3)
      : Promise.resolve({ data: [] }),
  ]);
  const customBadges = own.get(c.id)?.custom ?? [];
  const planLevel = Number(lvl ?? 0);
  const verified = !!c.verified_until && new Date(c.verified_until) > new Date();
  const packages = (pk ?? []) as PackageResult[];
  const point = (pt?.[0] ?? undefined) as { lat: number | null; lng: number | null } | undefined;

  const types: Record<string, string> = { "safari-operators": "TravelAgency", "travel-agencies": "TravelAgency", "holiday-specialists": "TravelAgency", "car-hire-transfers": "LocalBusiness", "hotels-lodges": "LodgingBusiness" };
  const businessType = types[c.category?.slug ?? ""] ?? "Organization";
  const images = [...new Set([schemaImage(c.cover_url), schemaImage(c.logo_url)].filter(Boolean))];
  const hasAddress = !!(c.address || c.location?.name);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": businessType !== "Organization" && !hasAddress ? "Organization" : businessType,
    "@id": `${siteUrl()}/companies/${c.slug}#business`,
    name: niceName(c.name),
    description: toPlain(c.description, 500) || undefined,
    url: `${siteUrl()}/companies/${c.slug}`,
    image: images.length ? images : undefined,
    logo: schemaImage(c.logo_url),
    mainEntityOfPage: { "@type": "WebPage", "@id": `${siteUrl()}/companies/${c.slug}`, isPartOf: { "@id": websiteId() } },
    telephone: c.is_sample ? undefined : c.phone ?? undefined,
    address: hasAddress ? { "@type": "PostalAddress", addressLocality: c.location?.name, addressRegion: c.location?.county, addressCountry: "KE", streetAddress: c.address || undefined } : undefined,
    geo: point?.lat != null && point?.lng != null ? { "@type": "GeoCoordinates", latitude: point.lat, longitude: point.lng } : undefined,
  };

  const name = niceName(c.name);
  const socials = Object.entries((c.socials ?? {}) as Record<string, string>).filter(([k, v]) => SOCIAL_LABELS[k] && /^https?:\/\//.test(v));
  const directions = directionsUrl(name, point?.lat, point?.lng, c.location?.name);
  const hotels = (hotelRows ?? []) as unknown as Hotel[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const similar: CompanyResult[] = ((similarRows ?? []) as any[]).map((x) => ({ ...x, category: x.category?.name ?? null, category_slug: x.category?.slug ?? null, location: x.location?.name ?? null, location_slug: x.location?.slug ?? null, lat: null, lng: null, distance_km: null, total: 0 }));
  const simBadges = await getBadges(similar.map((x) => x.id));
  const sections: [string, string][] = [["about", "About"], ...(packages.length ? [["packages", "Tours"] as [string, string]] : []), ...(hotels.length ? [["stays", "Stays"] as [string, string]] : []), ["location", "Location"], ["contact", "Contact"]];
  const waMessage = `Hello ${name}, I found you on Tour Companies in Kenya (${siteUrl()}/companies/${c.slug}). `;
  const yearsLine = c.licence_number ? `Licence no. ${c.licence_number}` : null;

  return (
    <div className="bg-[#f6f7f2] pb-24 lg:pb-12">
      {!c.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Track view="company_view" company={c.id} />

      <section className="wrap pt-5">
        <div className="relative h-[260px] overflow-hidden rounded-[28px] bg-brand-deep md:h-[380px]">
          {c.cover_url ? <Image src={c.cover_url} unoptimized={isPrebuiltImage(c.cover_url)} alt={`${name}`} fill priority sizes="(max-width:1400px) 100vw, 1400px" className="object-cover" /> : <InitialsCover name={c.name} size="xl" />}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#0b2a1c00_45%,#0b2a1ccc)]" />
          <Breadcrumbs tone="dark" className="absolute left-4 right-16 top-4 [&_ol]:bg-black/30" items={[{ href: "/companies", label: "Tour companies" }, ...(c.category ? [{ href: categoryHref(c.category.slug), label: c.category.name }] : []), { label: niceName(c.name) }]} />
          <div className="absolute right-5 top-5 flex items-center gap-2">
            <FavouriteButton kind="company" id={c.id} className="bg-white/90" />
          </div>
          {c.cover_url && c.cover_source && <span className="absolute bottom-3 right-4 rounded bg-black/40 px-2 py-0.5 text-[10px] text-white/85">Photo: {c.cover_source}</span>}
        </div>

        <div className="relative z-10 mx-3 -mt-20 rounded-[24px] bg-white p-5 shadow-[0_24px_60px_-30px_#0b2a1c80] ring-1 ring-[#e8ece5] md:mx-8 md:-mt-24 md:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-center">
            <div className="relative -mt-14 grid size-24 shrink-0 place-items-center overflow-hidden rounded-[22px] border-4 border-white bg-brand-mint text-brand shadow-lg md:-mt-0 md:size-28">
              {c.logo_url ? <Image src={c.logo_url} unoptimized={isPrebuiltImage(c.logo_url)} alt={`${name} logo`} fill sizes="112px" className="object-cover" /> : <CategoryIcon name={c.category?.icon ?? "compass"} className="size-11" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {assignedCategories.map((cat) => <Link key={cat.id} href={categoryHref(cat.slug)} className="rounded-full bg-brand-mint px-3 py-1 text-xs font-bold text-brand hover:bg-brand hover:text-white">{cat.name}</Link>)}
                {planLevel >= 1 && <PlanBadge level={planLevel} />}
                {customBadges.map((b) => <CustomBadge key={b.slug} b={b} size="md" />)}
                {c.licence_verified && <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f3fd] px-3 py-1 text-xs font-bold text-[#1677c4]"><BadgeCheck className="size-3.5" /> Licence checked</span>}
                {c.is_sample && <Badge variant="sample">Sample listing</Badge>}
              </div>
              <h1 className="mt-2 text-[clamp(28px,3.6vw,44px)] font-bold leading-[1.08] tracking-[-0.02em]">
                {name}{verified && <VerifiedTick size={28} className="ml-2 -mt-1" until={formatDate(c.verified_until.slice(0, 10))} />}
              </h1>
              {c.tagline && <p className="mt-1.5 text-[15px] text-[#56645b]">{c.tagline}</p>}
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#56645b]">
                <span className="flex items-center gap-1.5"><MapPin className="size-4 text-accent" /> {[c.address, c.location?.name, c.location?.county && c.location.county !== c.location.name ? `${c.location.county} County` : null].filter(Boolean).join(", ") || "Kenya"}</span>
                {yearsLine && <span>{yearsLine}</span>}
              </p>
            </div>
            <div className="flex flex-col gap-2 md:w-[230px]">
              {!c.is_sample && <CallWhatsApp className="flex-col [&>a]:w-full [&>a]:flex-none" phone={c.phone} whatsapp={c.whatsapp} message={waMessage} />}
              <a href="#enquire" className="inline-flex h-11 items-center justify-center rounded-xl border border-line text-sm font-bold hover:border-brand hover:text-brand">Send an enquiry</a>
            </div>
          </div>
        </div>
      </section>

      <JumpNav sections={sections} label="Company sections" className="mt-8 bg-[#f6f7f2]/95" />

      <div className="wrap grid grid-cols-1 gap-8 pt-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <Section id="about" eyebrow="About" title={`About ${name}`}>
            <div className="mb-6 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-3">
              <Fact icon={Building2} label="Categories" value={assignedCategories.map((cat) => cat.name).join(", ") || c.category?.name} />
              <Fact icon={MapPin} label="Based in" value={c.location?.name} />
              <Fact icon={Compass} label="Tours listed" value={packages.length ? `${packages.length} ${packages.length === 1 ? "tour" : "tours"}` : null} />
              <Fact icon={BedDouble} label="Properties" value={hotels.length ? `${hotels.length} listed` : null} />
              <Fact icon={ShieldCheck} label="Status" value={verified ? "Verified business" : c.licence_verified ? "Licence checked" : null} />
              <Fact icon={Globe} label="Website" value={c.website ? <a href={c.website} target="_blank" rel="noopener nofollow" data-track="website" className="block max-w-full [overflow-wrap:anywhere] hover:text-brand">{c.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "")}</a> : null} />
            </div>
            {c.description ? <RichText html={await linkedHtml(c.description, { self: `/companies/${c.slug}`, avoid: [c.name], exclude: [c.category ? categoryHref(c.category.slug) : null], max: 3 })} className="text-[15.5px]" /> : (
              <p className="text-[15px] text-[#56645b]">{name} is a {(c.category?.name ?? "travel business").toLowerCase()} based in {c.location?.name ?? "Kenya"}. Contact them directly for trips, prices and availability.</p>
            )}
            {c.services.length > 0 && <Chips title="Services" items={c.services} />}
            {c.amenities?.length > 0 && <Chips title="Amenities & facilities" items={c.amenities} />}
            {c.destinations.length > 0 && <Chips title="Destinations covered" items={c.destinations} pin />}
          </Section>

          {packages.length > 0 && (
            <Section id="packages" eyebrow="Tours" title={`Tours by ${name}`}>
              <div className="phone-grid grid gap-5 md:grid-cols-2">{packages.map((p) => <PackageCard key={p.id} p={p} />)}</div>
            </Section>
          )}

          {hotels.length > 0 && (
            <Section id="stays" eyebrow="Stays" title={`Places to stay by ${name}`}>
              <div className="phone-grid grid gap-5 md:grid-cols-2">{hotels.map((x) => <HotelCard key={x.id} h={x} />)}</div>
            </Section>
          )}

          <Section id="location" eyebrow="Location" title="Find them" action={<DirectionsButton href={directions} />}>
            {point?.lat != null && point.lng != null ? (
              <div className="overflow-hidden rounded-2xl ring-1 ring-line"><DirectoryMap height={320} points={[{ id: c.id, lat: point.lat, lng: point.lng, title: name, subtitle: c.address ?? c.location?.name }]} /></div>
            ) : (
              <a href={directions} target="_blank" rel="noopener" className="flex h-36 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#e3f4f1,#f5f8f3)] text-sm font-bold text-brand ring-1 ring-line">Search {name} on Google Maps →</a>
            )}
          </Section>

          <div className="flex gap-3 rounded-2xl bg-[#fff7e8] p-4 text-sm text-[#5b4a2a] ring-1 ring-[#f3e2bd]">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#b7791f]" />
            <p>
              Before you pay, ask for the company’s current tourism licence and confirm it with the{" "}
              <a className="font-bold underline" href="https://www.tra.go.ke/" target="_blank" rel="noopener">Tourism Regulatory Authority</a>. A listing on this site is not proof of licensing.
            </p>
          </div>

          {similar.length > 0 && (
            <section>
              <div className="mb-4 flex items-end justify-between gap-3">
                <h2 className="text-[22px] font-bold md:text-[26px]">Similar {c.category?.name?.toLowerCase() ?? "companies"}</h2>
                <Link href={c.category ? categoryHref(c.category.slug) : "/companies"} className="text-sm font-bold text-brand hover:underline">View all →</Link>
              </div>
              <div className="phone-grid grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{similar.map((x) => <CompanyCard key={x.id} c={x} badges={simBadges.get(x.id)} />)}</div>
            </section>
          )}
        </div>

        <aside id="contact" className="scroll-mt-36">
          <div className="space-y-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] [scrollbar-width:thin] lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:pb-2 lg:-mx-1">
            {!c.is_sample && (c.phone || c.email || c.website || c.whatsapp || Object.keys(c.socials ?? {}).length > 0) && (
              <Card className="p-5">
                <h2 className="mb-3 font-bold">Contact {name}</h2>
                <ul className="space-y-2.5 text-sm">
                  {c.phone && <li><a className="flex items-center gap-2 hover:text-brand" href={`tel:${c.phone.replace(/\s/g, "")}`}><Phone className="size-4 text-brand" /> {c.phone}</a></li>}
                  {c.whatsapp && <li><a className="flex items-center gap-2 hover:text-brand" href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener"><MessageCircle className="size-4 text-brand" /> WhatsApp</a></li>}
                  {c.email && <li><a className="flex items-center gap-2 break-all hover:text-brand" href={`mailto:${c.email}`}><Mail className="size-4 shrink-0 text-brand" /> {c.email}</a></li>}
                  {c.website && <li><a className="flex items-center gap-2 break-all hover:text-brand" href={c.website} data-track="website" target="_blank" rel="noopener nofollow"><Globe className="size-4 shrink-0 text-brand" /> {c.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a></li>}
                </ul>
                <SocialLinks items={socials} />
              </Card>
            )}
            {c.opening_hours && (
              <Card className="p-5">
                <h2 className="mb-3 flex items-center gap-2 font-extrabold"><Clock className="size-4 text-brand" /> Opening hours</h2>
                <dl className="space-y-1 text-sm">
                  {DAYS.map((day) => {
                    const h = (c.opening_hours as Record<string, { open: string; close: string } | null>)[day];
                    return <div key={day} className="flex justify-between"><dt className="text-muted">{DAY_NAMES[day]}</dt><dd className="font-semibold">{h ? `${h.open} – ${h.close}` : "Closed"}</dd></div>;
                  })}
                </dl>
              </Card>
            )}
            {!c.is_sample && !c.owner_id && <ClaimCard slug={c.slug} name={name} />}
            <Card className="p-5" id="enquire">
              <h2 className="text-lg font-extrabold">Send an enquiry</h2>
              <p className="mb-4 mt-1 text-sm text-muted">Ask {name} about a trip, dates or prices. No booking fees.</p>
              <EnquiryForm companyId={c.id} companyName={name} isSample={c.is_sample} whatsapp={whatsappFor(c.whatsapp, c.phone)} />
            </Card>
          </div>
        </aside>
      </div>
      {!c.is_sample && <MobileActionBar phone={c.phone} whatsapp={c.whatsapp} message={waMessage} />}
    </div>
  );
}

function Chips({ title, items, pin }: { title: string; items: string[]; pin?: boolean }) {
  return (
    <>
      <h3 className="mb-2.5 mt-7 text-sm font-bold uppercase tracking-wider text-muted">{title}</h3>
      <div className="flex flex-wrap gap-2">{items.map((s) => <span key={s} className="inline-flex items-center gap-1 rounded-full bg-[#f2f5f0] px-3.5 py-1.5 text-[13px] font-medium text-[#3d4a42]">{pin && <MapPin className="size-3.5 text-accent" />}{s}</span>)}</div>
    </>
  );
}

const SOCIAL_LABELS = SOCIAL_NETWORKS;

function SocialLinks({ items }: { items: [string, string][] }) {
  if (!items.length) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
      {items.map(([k, v]) => (
        <a key={k} href={v} target="_blank" rel="noopener nofollow" className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3.5 text-xs font-bold text-[#3d4a42] transition hover:-translate-y-0.5 hover:border-brand hover:shadow-sm">
          <SocialIcon network={k} size={26} /> {SOCIAL_LABELS[k]}
        </a>
      ))}
    </div>
  );
}

/** Built on first visit, then served from cache (refreshed every 2 minutes or when edited). */
export function generateStaticParams() {
  return [];
}
