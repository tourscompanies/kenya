import { Track } from "@/components/site/track";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { withCovers } from "@/lib/cover";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowRight, BadgeCheck, Compass, Globe, Mail, MapPin, MessageCircle, Phone, ShieldAlert } from "@/lib/icons";
import { DAYS, DAY_NAMES } from "@/lib/get-listed";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/site/icons";
import { PackageCard } from "@/components/site/package-card";
import { ExpandableLocationMap } from "@/components/site/expandable-location-map";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { CallWhatsApp } from "@/components/site/call-whatsapp";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import type { CompanyResult, Hotel, PackageResult } from "@/lib/types";
import { formatDate, niceName, siteUrl, categoryHref, whatsappFor, canonicalAlt } from "@/lib/utils";
import { toPlain } from "@/lib/rich-text";
import { RichText } from "@/components/editor/rich-text";
import { CompanyPhotoGallery } from "@/components/site/company-photo-gallery";
import { PlanBadge, VerifiedTick } from "@/components/site/verified-tick";
import { JumpNav } from "@/components/site/jump-nav";
import { HotelCard } from "@/components/site/hotel-card";
import { CompanyCard } from "@/components/site/company-card";
import { DirectionsButton, MobileActionBar, Section, directionsUrl } from "@/components/site/listing-ui";
import { HOTEL_SELECT } from "@/lib/queries";
import { getBadges } from "@/lib/badges";
import { CustomBadge } from "@/components/site/custom-badge";
import { schemaImage, websiteId } from "@/lib/schema";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { linkedHtml, loadLinkTargets } from "@/lib/linking";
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
  if (c.description) void loadLinkTargets(); // Overlap link lookup with related content.

  const supabase = await createClient();
  const selectedIds: number[] = c.category_ids ?? (c.category_id ? [c.category_id] : []);
  // Fetch independent profile data concurrently.
  const [{ data: pk }, { data: pt }, own, { data: hotelRows }, { data: similarRows }, { data: categoryRows }, { data: foundingRows }] = await Promise.all([
    supabase.rpc("search_packages_v2", { company: c.slug, lim: 50 }),
    supabase.rpc("company_coords", { cid: c.id }),
    getBadges([c.id]),
    supabase.from("hotels").select(HOTEL_SELECT).eq("company_id", c.id).eq("status", "published").limit(6),
    selectedIds.length
      ? supabase.from("companies").select("id, slug, name, tagline, description, logo_url, cover_url, services, destinations, licence_verified, featured, is_sample, category:categories(name, slug), location:locations(name, slug)").eq("status", "approved").overlaps("category_ids", selectedIds).neq("id", c.id).not("cover_url", "is", null).limit(3)
      : Promise.resolve({ data: [] }),
    selectedIds.length ? supabase.from("categories").select("id, name, slug").in("id", selectedIds) : Promise.resolve({ data: [] }),
    supabase.rpc("founding_members_in", { ids: [c.id] }),
  ]);
  const founding = ((foundingRows ?? []) as unknown[]).length > 0;
  const assignedCategories = selectedIds.flatMap((id) => (categoryRows ?? []).filter((cat) => cat.id === id));
  const customBadges = own.get(c.id)?.custom ?? [];
  // Keep the main profile badge row compact; staff-configured sort order determines priority.
  const primaryBadges = customBadges.slice(0, 3);
  const remainingBadges = customBadges.slice(3);
  const planLevel = own.get(c.id)?.plan ?? 0;
  const verified = !!c.verified_until && new Date(c.verified_until) > new Date();
  const packages = withCovers(pk as PackageResult[] | null);
  const photos = [
    ...(c.cover_url ? [{ src: String(c.cover_url), label: niceName(c.name), credit: c.cover_source ? String(c.cover_source) : undefined }] : []),
    ...packages.filter(p => p.cover_url && !p.is_sample).slice(0, 8).map(p => ({ src: p.cover_url!, label: `Tour package: ${p.title}` })),
  ];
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
  const sections: [string, string][] = [["about", "Overview"], ...(packages.length ? [["packages", "Tours"] as [string, string]] : []), ...(hotels.length ? [["stays", "Stays"] as [string, string]] : []), ["location", "Location"], ...(!c.is_sample ? [["contact", "Contact"] as [string, string]] : []), ["enquire", "Enquire"]];
  const waMessage = `Hello ${name}, I found you on Tour Companies in Kenya (${siteUrl()}/companies/${c.slug}). `;
  const hasHours = !!c.opening_hours && Object.values(c.opening_hours).some(Boolean);
  const showContact = !c.is_sample;
  const hasExtraDetails = assignedCategories.some(cat => cat.slug !== c.category?.slug) || remainingBadges.length > 0 || c.licence_verified || c.licence_number;

  return (
    <div className="bg-[#f4f8f6] pb-24 lg:pb-14">
      {!c.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Track view="company_view" company={c.id} />

      <section className="border-b border-line bg-white"><div className="wrap pt-4 sm:pt-6">
        <Breadcrumbs className="mb-3" items={[{ href: "/companies", label: "Tour companies" }, ...(c.category ? [{ href: categoryHref(c.category.slug), label: c.category.name }] : []), { label: name }]} />
        <div className="relative">
          <CompanyPhotoGallery photos={photos} title={name} />
          <div className="absolute right-3 top-3 z-10 sm:right-5 sm:top-5">
            <FavouriteButton kind="company" id={c.id} className="bg-white/95" />
          </div>
        </div>

        <div className="relative py-5 sm:py-7 lg:py-8">
          <div className="flex flex-wrap items-start gap-3 sm:gap-5 lg:items-center">
            <div className="relative grid size-[68px] shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-white text-brand shadow-sm sm:size-24 lg:size-28">
              {c.logo_url ? <Image src={c.logo_url} unoptimized={isPrebuiltImage(c.logo_url)} alt={`${name} logo`} fill sizes="(max-width:639px) 76px, 112px" className="object-contain p-1" /> : <CategoryIcon name={c.category?.icon ?? "compass"} className="size-9" />}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[clamp(23px,3.2vw,44px)] font-extrabold leading-[1.15] tracking-[-0.04em] text-brand-deep [overflow-wrap:anywhere]">
                {name}{verified && <VerifiedTick size={22} className="ml-1.5 -mt-0.5" until={formatDate(c.verified_until.slice(0, 10))} />}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {c.category && <Link href={categoryHref(c.category.slug)} className="rounded-full bg-brand-mint px-2.5 py-1 text-xs font-bold text-brand-deep hover:text-brand">{c.category.name}</Link>}
                {planLevel >= 1 && <PlanBadge level={planLevel} />}
                {founding && <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-accent-dark" title="One of our first 100 paying members">★ Founding Member</span>}
                {primaryBadges.map(b => <CustomBadge key={b.slug} b={b} size="md" className="max-w-full whitespace-normal break-words" />)}
                {c.is_sample && <Badge variant="sample">Sample listing</Badge>}
              </div>
              {c.tagline && <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[16px]">{c.tagline}</p>}
              {c.location?.name && <p className="mt-2 flex items-start gap-1.5 text-sm text-muted"><MapPin className="mt-0.5 size-4 shrink-0 text-accent" />{c.location.name}{c.location.county && c.location.county !== c.location.name ? `, ${c.location.county} County` : ""}</p>}
            </div>
            <div className="flex w-full shrink-0 flex-wrap items-center gap-2 lg:w-[245px]">
              {!c.is_sample && <CallWhatsApp className="w-full [&>a]:flex-1 [&>a]:px-3 [&>a]:text-xs" phone={c.phone} whatsapp={c.whatsapp} message={waMessage} />}
              <a href="#enquire" className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold text-brand hover:bg-brand-mint"><MessageCircle className="size-4" /> Send enquiry</a>
            </div>
          </div>
          {hasExtraDetails && <details className="mt-3 border-t border-line pt-3">
            <summary className="cursor-pointer text-xs font-semibold text-brand">More business details</summary>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {assignedCategories.filter(cat => cat.slug !== c.category?.slug).map(cat => <Link key={cat.id} href={categoryHref(cat.slug)} className="rounded-full bg-brand-mint px-3 py-1 text-xs font-bold text-brand">{cat.name}</Link>)}
              {remainingBadges.map(b => <CustomBadge key={b.slug} b={b} size="md" />)}
              {c.licence_verified && <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f3fd] px-3 py-1 text-xs font-bold text-[#1677c4]"><BadgeCheck className="size-3.5" /> Licence checked</span>}
              {c.licence_number && <span className="text-xs text-muted">Licence no. {c.licence_number}</span>}
            </div>
          </details>}
        </div>
      </div></section>

      <JumpNav sections={sections} label="Company sections" className="mt-0 bg-white shadow-[0_5px_20px_#102e2b08]" />

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-4 pt-5 lg:grid-cols-[minmax(0,1fr)_365px] lg:items-start lg:gap-7 lg:pt-8">
        <div className="order-1 min-w-0 space-y-4 lg:order-none lg:space-y-6">
          <Section id="about" title={`About ${name}`} eyebrow="Company overview" className="p-5 sm:p-7 lg:p-8">
            {c.description ? <RichText html={await linkedHtml(c.description, { self: `/companies/${c.slug}`, avoid: [c.name], exclude: [c.category ? categoryHref(c.category.slug) : null], max: 3 })} className="text-[16px]" /> : (
              <p className="text-[16px] text-[#56645b]">{name} is a {(c.category?.name ?? "travel business").toLowerCase()} based in {c.location?.name ?? "Kenya"}. Contact them directly for trips, prices and availability.</p>
            )}
            {!!(c.services?.length || c.amenities?.length || c.destinations?.length) && <details className="mt-4 border-t border-line pt-3"><summary className="cursor-pointer text-sm font-bold text-brand">Services & destinations</summary>
              {!!c.services?.length && <Chips title="Services" items={c.services} />}
              {!!c.amenities?.length && <Chips title="Amenities & facilities" items={c.amenities} />}
              {!!c.destinations?.length && <Chips title="Destinations covered" items={c.destinations} pin />}
            </details>}
          </Section>

          {packages.length > 0 && (
            <Section id="packages" title={`Tours by ${name}`} eyebrow={`${packages.length} ${packages.length === 1 ? "tour" : "tours"} available`} className="p-5 sm:p-7 lg:p-8">
              <div className="phone-grid grid gap-5 md:grid-cols-2">{packages.map((p) => <PackageCard key={p.id} p={p} />)}</div>
            </Section>
          )}

          {hotels.length > 0 && (
            <Section id="stays" title={`Places to stay by ${name}`} className="p-5 sm:p-7 lg:p-8">
              <div className="phone-grid grid gap-5 md:grid-cols-2">{hotels.map((x) => <HotelCard key={x.id} h={x} />)}</div>
            </Section>
          )}

          <Section id="location" title="Location" className="p-5 sm:p-7 lg:p-8" action={<DirectionsButton href={directions} />}>
            {c.address && <p className="mb-3 text-sm leading-relaxed text-muted">{c.address}</p>}
            {point?.lat != null && point.lng != null ? (
              <ExpandableLocationMap points={[{ id: c.id, lat: point.lat, lng: point.lng, title: name, subtitle: c.address ?? c.location?.name }]} />
            ) : (
              <a href={directions} target="_blank" rel="noopener" className="inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline">View on Google Maps →</a>
            )}
          </Section>

          <div className="flex gap-2 rounded-xl bg-[#fff7e8] p-3 text-xs leading-relaxed text-[#5b4a2a] ring-1 ring-[#f3e2bd]">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#b7791f]" />
            <p>
              Before you pay, ask for the company’s current tourism licence and confirm it with the{" "}
              <a className="font-bold underline" href="https://www.tra.go.ke/" target="_blank" rel="noopener">Tourism Regulatory Authority</a>. A listing on this site is not proof of licensing.
            </p>
          </div>


        </div>

        <aside className="contents lg:block">
          <div className="contents lg:block lg:min-w-0 lg:space-y-4">
            {showContact && (
              <Card id="contact" className="order-2 scroll-mt-36 rounded-[22px] p-5 sm:p-6 lg:order-none">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-brand">Direct contact</p><h2 className="mb-5 text-xl font-extrabold tracking-tight text-brand-deep">Contact {name}</h2>
                <ul className="space-y-3 text-sm">
                  {c.phone && <li><a className="flex min-w-0 items-center gap-2.5 hover:text-brand" href={`tel:${c.phone.replace(/\s/g, "")}`}><Phone className="size-4 shrink-0 text-brand" /> <span className="min-w-0 [overflow-wrap:anywhere]">{c.phone}</span></a></li>}
                  {!c.phone && c.whatsapp && <li><a className="flex items-center gap-2.5 hover:text-brand" href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener"><WhatsAppIcon className="size-4 shrink-0 text-brand" /> WhatsApp</a></li>}
                  {c.email && <li><a className="flex min-w-0 items-center gap-2.5 hover:text-brand" href={`mailto:${c.email}`}><Mail className="size-4 shrink-0 text-brand" /> <span className="min-w-0 [overflow-wrap:anywhere]">{c.email}</span></a></li>}
                  {c.website && <li><a className="flex min-w-0 items-center gap-2.5 hover:text-brand" href={c.website} data-track="website" target="_blank" rel="noopener nofollow"><Globe className="size-4 shrink-0 text-brand" /> <span className="min-w-0 [overflow-wrap:anywhere]">{c.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span></a></li>}
                </ul>
                <Link href={`/plan-safari?company=${encodeURIComponent(c.slug)}`} className="group relative mt-5 flex min-h-[70px] items-center gap-3 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#ffd76a,#f4b400_45%,#e08a00)] px-4 py-3 text-[#3d2600] shadow-[0_10px_25px_-12px_#b66b00] ring-2 ring-[#ffe9a8] transition hover:brightness-105 focus-visible:outline-offset-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/30 text-[#7a4a00]"><Compass className="size-6" /></span>
                  <span className="min-w-0 flex-1"><strong className="block text-[16px] font-extrabold">Plan a safari</strong><span className="mt-0.5 block text-xs font-medium leading-snug text-[#593600]">Tailor your trip · Free enquiry</span></span>
                  <ArrowRight className="size-5 shrink-0 transition group-hover:translate-x-0.5" />
                </Link>
                {!c.owner_id && (
                  <Link href={`/claim/${c.slug}`} className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-brand/40 bg-white px-4 py-3 text-sm font-bold text-brand transition hover:bg-brand-mint focus-visible:outline-offset-4">
                    <BadgeCheck className="size-5 shrink-0" /> Claim this listing <ArrowRight className="size-4 shrink-0" />
                  </Link>
                )}
                {socials.length > 0 && <details className="mt-4 border-t border-line pt-3"><summary className="cursor-pointer text-xs font-semibold text-brand">Social media</summary><SocialLinks items={socials} /></details>}
                {hasHours && <details className="mt-4 border-t border-line pt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-brand">Opening hours</summary>
                  <dl className="mt-3 space-y-1.5 text-sm">{DAYS.map(day => {
                    const h = (c.opening_hours as Record<string, { open: string; close: string } | null>)[day];
                    return <div key={day} className="flex justify-between gap-3"><dt className="text-muted">{DAY_NAMES[day]}</dt><dd className="font-semibold">{h ? `${h.open} – ${h.close}` : "Closed"}</dd></div>;
                  })}</dl>
                </details>}
              </Card>
            )}
            <Card className="order-4 w-full min-w-0 max-w-full scroll-mt-36 rounded-[22px] border-t-4 border-t-brand p-5 sm:p-6 lg:order-none" id="enquire">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-brand">No booking fees</p><h2 className="text-xl font-extrabold tracking-tight text-brand-deep">Plan your trip</h2>
              <p className="mb-4 mt-1 text-sm text-muted">Ask {name} about a trip, dates or prices.</p>
              <EnquiryForm companyId={c.id} companyName={name} isSample={c.is_sample} whatsapp={whatsappFor(c.whatsapp, c.phone)} />
            </Card>
          </div>
        </aside>
      </div>
          {similar.length > 0 && (
            <section className="wrap mt-8">
              <div className="mb-4 flex items-end justify-between gap-3">
                <h2 className="text-[22px] font-bold md:text-[26px]">Similar {c.category?.name?.toLowerCase() ?? "companies"}</h2>
                <Link href={c.category ? categoryHref(c.category.slug) : "/companies"} className="text-sm font-bold text-brand hover:underline">View all →</Link>
              </div>
              <div className="phone-grid grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{similar.map((x) => <CompanyCard key={x.id} c={x} badges={simBadges.get(x.id)} />)}</div>
            </section>
          )}
      {!c.is_sample && <MobileActionBar phone={c.phone} whatsapp={c.whatsapp} message={waMessage} />}
    </div>
  );
}

function Chips({ title, items, pin }: { title: string; items: string[]; pin?: boolean }) {
  return (
    <>
      <h3 className="mb-2.5 mt-7 text-sm font-bold uppercase tracking-wider text-muted">{title}</h3>
      <div className="flex flex-wrap gap-2">{items.map((s) => <span key={s} className="inline-flex items-center gap-1 rounded-full bg-[#f2f5f0] px-3.5 py-1.5 text-[14px] font-medium text-[#3d4a42]">{pin && <MapPin className="size-3.5 text-accent" />}{s}</span>)}</div>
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
