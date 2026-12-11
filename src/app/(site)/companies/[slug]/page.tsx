import { Track } from "@/components/site/track";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BadgeCheck, Clock, Globe, Mail, MapPin, MessageCircle, Phone, ShieldAlert } from "lucide-react";
import { DAYS, DAY_NAMES } from "@/lib/get-listed";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/site/icons";
import { PackageCard } from "@/components/site/package-card";
import { DirectoryMap } from "@/components/site/map";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { CallWhatsApp } from "@/components/site/call-whatsapp";
import { ClaimCard } from "@/components/site/claim-card";
import { createClient } from "@/lib/supabase/server";
import type { PackageResult } from "@/lib/types";
import { formatDate, siteUrl } from "@/lib/utils";
import { toPlain } from "@/lib/rich-text";
import { RichText } from "@/components/editor/rich-text";
import { InitialsCover } from "@/components/site/initials-cover";
import { VerifiedTick } from "@/components/site/verified-tick";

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
    title: `${c.name} — ${c.category?.name ?? "Tour company"}${where}`,
    description: c.tagline || toPlain(c.description, 155),
    alternates: { canonical: `/companies/${c.slug}` },
    openGraph: { images: c.cover_url ? [c.cover_url] : undefined },
    robots: c.is_sample ? { index: false } : undefined,
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await getCompany(slug);
  if (!c) notFound();

  const supabase = await createClient();
  const [{ data: pk }, { data: pt }, { data: lvl }] = await Promise.all([
    supabase.rpc("search_packages", { company: c.slug, lim: 50 }),
    supabase.rpc("company_coords", { cid: c.id }),
    supabase.rpc("plan_level", { cid: c.id }),
  ]);
  const planLevel = Number(lvl ?? 0);
  const verified = !!c.verified_until && new Date(c.verified_until) > new Date();
  const packages = (pk ?? []) as PackageResult[];
  const point = (pt?.[0] ?? undefined) as { lat: number | null; lng: number | null } | undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: c.name,
    description: toPlain(c.description, 500) || undefined,
    url: `${siteUrl()}/companies/${c.slug}`,
    image: c.cover_url ?? c.logo_url ?? undefined,
    telephone: c.is_sample ? undefined : c.phone ?? undefined,
    address: { "@type": "PostalAddress", addressLocality: c.location?.name, addressRegion: c.location?.county, addressCountry: "KE", streetAddress: c.address ?? undefined },
    geo: point?.lat ? { "@type": "GeoCoordinates", latitude: point.lat, longitude: point.lng } : undefined,
  };

  return (
    <>
      {!c.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Track view="company_view" company={c.id} />
      <section className="relative h-[220px] bg-brand-deep md:h-[280px]">
        {c.cover_url ? <Image src={c.cover_url} alt="" fill priority sizes="100vw" className="object-cover opacity-80" /> : <InitialsCover name={c.name} size="xl" />}
        <div className="absolute inset-0 bg-[linear-gradient(0deg,#095a2dcc,transparent_70%)]" />
        {c.cover_url && c.cover_source && <span className="absolute bottom-2 right-3 rounded bg-black/40 px-2 py-0.5 text-[10px] text-white/85">Photo: {c.cover_source}</span>}
      </section>
      <div className="wrap relative -mt-16 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-soft md:p-8">
            <nav className="mb-4 text-xs text-muted" aria-label="Breadcrumb">
              <Link href="/companies" className="hover:underline">Tour companies</Link>
              {c.category && <> / <Link href={`/companies?cat=${c.category.slug}`} className="hover:underline">{c.category.name}</Link></>}
            </nav>
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-mint text-brand">
                {c.logo_url ? <Image src={c.logo_url} alt={`${c.name} logo`} fill sizes="80px" className="object-cover" /> : <CategoryIcon name={c.category?.icon ?? "compass"} className="size-10" />}
              </div>
              <div>
                <div className="flex items-start gap-3"><h1 className="text-[clamp(28px,3.4vw,42px)] font-extrabold">{c.name}{verified && <VerifiedTick size={26} className="ml-2 -mt-1" until={formatDate(c.verified_until.slice(0, 10))} />}</h1><FavouriteButton kind="company" id={c.id} className="mt-1.5 shrink-0 border border-line" /></div>
                {c.tagline && <p className="mt-1 text-muted">{c.tagline}</p>}
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
                  <span className="flex items-center gap-1 text-muted"><MapPin className="size-4" /> {c.location?.name ?? "Kenya"}{c.location?.county && c.location.county !== c.location.name ? `, ${c.location.county} County` : ""}</span>
                  {c.category && <Badge variant="muted">{c.category.name}</Badge>}
                  {c.is_sample && <Badge variant="sample">Sample listing</Badge>}
                  {c.licence_verified ? <Badge><BadgeCheck className="size-3" /> Licence checked</Badge> : null}
                  {planLevel >= 2 && <span className="inline-flex items-center gap-1 rounded-md bg-[linear-gradient(135deg,#ffd76a,#f4b400)] px-2 py-0.5 text-[11px] font-extrabold text-[#3d2600]">★ {PLAN_LEVEL_NAMES[Math.min(3, planLevel)]} member</span>}
                </div>
              </div>
            </div>
            {!c.is_sample && (
              <CallWhatsApp className="mt-5 border-t border-line pt-5" phone={c.phone} whatsapp={c.whatsapp} message={`Hello ${c.name}, I found you on Tour Companies in Kenya (${siteUrl()}/companies/${c.slug}). `} />
            )}
          </div>

          <section className="mt-8">
            <span className="eyebrow">About</span>
            <h2 className="mb-3 mt-1.5 text-2xl font-extrabold">About {c.name}</h2>
            <RichText html={c.description} />
            {c.services.length > 0 && (
              <>
                <h3 className="mb-2.5 mt-6 font-extrabold">Services</h3>
                <div className="flex flex-wrap gap-2">{c.services.map((s: string) => <Badge key={s} variant="muted" className="px-3 py-1.5 text-xs">{s}</Badge>)}</div>
              </>
            )}
            {c.amenities?.length > 0 && (
              <>
                <h3 className="mb-2.5 mt-6 font-extrabold">Amenities & facilities</h3>
                <div className="flex flex-wrap gap-2">{c.amenities.map((s: string) => <Badge key={s} variant="muted" className="px-3 py-1.5 text-xs">{s}</Badge>)}</div>
              </>
            )}
            {c.destinations.length > 0 && (
              <>
                <h3 className="mb-2.5 mt-6 font-extrabold">Destinations covered</h3>
                <div className="flex flex-wrap gap-2">{c.destinations.map((s: string) => <Badge key={s} className="px-3 py-1.5 text-xs"><MapPin className="size-3" /> {s}</Badge>)}</div>
              </>
            )}
          </section>

          <section className="mt-10" id="packages">
            <span className="eyebrow">Packages</span>
            <h2 className="mb-4 mt-1.5 text-2xl font-extrabold">Travel packages by {c.name}</h2>
            {packages.length ? (
              <div className="grid gap-5 md:grid-cols-2">{packages.map((p) => <PackageCard key={p.id} p={p} />)}</div>
            ) : (
              <p className="rounded-xl border border-line bg-white p-5 text-sm text-muted">This company hasn’t published packages yet. Send an enquiry to ask for a tailor-made itinerary.</p>
            )}
          </section>

          {point?.lat != null && point.lng != null && (
            <section className="mt-10">
              <h2 className="mb-4 text-2xl font-extrabold">Location</h2>
              <div className="overflow-hidden rounded-2xl border border-line bg-white p-2">
                <DirectoryMap height={320} points={[{ id: c.id, lat: point.lat, lng: point.lng, title: c.name, subtitle: c.address ?? c.location?.name }]} />
              </div>
            </section>
          )}

          <div className="mt-8 flex gap-3 rounded-xl border border-line bg-cream p-4 text-sm text-[#46564d]">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-accent" />
            <p>
              Before you pay, ask for the company’s current tourism licence and confirm it with the{" "}
              <a className="font-bold text-brand underline" href="https://www.tra.go.ke/" target="_blank" rel="noopener">Tourism Regulatory Authority</a>. A listing on this site is not proof of licensing.
            </p>
          </div>
        </div>

        <aside className="lg:pt-[88px]">
          <div className="space-y-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] [scrollbar-width:thin] lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:pb-2 lg:-mx-1">
            {!c.is_sample && (c.phone || c.email || c.website || c.whatsapp || Object.keys(c.socials ?? {}).length > 0) && (
              <Card className="p-5">
                <h2 className="mb-3 font-extrabold">Contact</h2>
                <ul className="space-y-2.5 text-sm">
                  {c.phone && <li><a className="flex items-center gap-2 hover:text-brand" href={`tel:${c.phone.replace(/\s/g, "")}`}><Phone className="size-4 text-brand" /> {c.phone}</a></li>}
                  {c.whatsapp && <li><a className="flex items-center gap-2 hover:text-brand" href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener"><MessageCircle className="size-4 text-brand" /> WhatsApp</a></li>}
                  {c.email && <li><a className="flex items-center gap-2 break-all hover:text-brand" href={`mailto:${c.email}`}><Mail className="size-4 shrink-0 text-brand" /> {c.email}</a></li>}
                  {c.website && <li><a className="flex items-center gap-2 break-all hover:text-brand" href={c.website} data-track="website" target="_blank" rel="noopener nofollow"><Globe className="size-4 shrink-0 text-brand" /> {c.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a></li>}
                </ul>
                <SocialLinks socials={c.socials as Record<string, string> | null} />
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
            {!c.is_sample && !c.owner_id && <ClaimCard slug={c.slug} name={c.name} />}
            <Card className="p-5" id="enquire">
              <h2 className="text-lg font-extrabold">Send an enquiry</h2>
              <p className="mb-4 mt-1 text-sm text-muted">Ask {c.name} about a trip, dates or prices.</p>
              <EnquiryForm companyId={c.id} companyName={c.name} isSample={c.is_sample} />
            </Card>
          </div>
        </aside>
      </div>
    </>
  );
}

const SOCIAL_LABELS: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", youtube: "YouTube", x: "X" };

function SocialLinks({ socials }: { socials: Record<string, string> | null }) {
  const items = Object.entries(socials ?? {}).filter(([k, v]) => SOCIAL_LABELS[k] && /^https?:\/\//.test(v));
  if (!items.length) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
      {items.map(([k, v]) => (
        <a key={k} href={v} target="_blank" rel="noopener nofollow" className="rounded-full bg-[#f2f5f0] px-3 py-1.5 text-xs font-bold text-[#3d4a42] hover:bg-brand hover:text-white">{SOCIAL_LABELS[k]}</a>
      ))}
    </div>
  );
}
