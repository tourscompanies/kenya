import { PageLinks } from "@/components/site/page-links";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { Track } from "@/components/site/track";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowRight, CalendarDays, Check, CircleAlert, Clock, Compass, Languages, MapPin, ShieldCheck, Sparkles, Star, UserRound, Users, X } from "@/lib/icons";
import { PackageHero } from "@/components/site/package-hero";
import { JumpNav } from "@/components/site/jump-nav";
import { BookTourCard } from "@/components/site/book-tour-card";
import { PartnerBookCard, PARTNER_REL } from "@/components/site/partner-book-card";
import { RememberView } from "@/components/site/recently-viewed";
import { Itinerary } from "@/components/site/itinerary";
import { ShareButtons } from "@/components/site/share-buttons";
import { ReviewForm } from "@/components/site/review-form";
import { PackageCard } from "@/components/site/package-card";
import { DirectoryMap } from "@/components/site/map";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { coverSrc, withCovers } from "@/lib/cover";
import type { Departure, Extra, Faq, ItineraryDay, PackageResult, Suit } from "@/lib/types";
import { cn, durationLabel, formatDate, formatKes, formatRange, siteUrl, whatsappFor, canonicalAlt, tripTitle, waNumber, CONTACT_PHONE } from "@/lib/utils";
import { toPlain } from "@/lib/rich-text";
import { dayTitle } from "@/lib/itinerary-pdf/day-title";
import { RichText } from "@/components/editor/rich-text";
import { linkedHtml, loadLinkTargets } from "@/lib/linking";
import { schemaImage } from "@/lib/schema";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { ItineraryDownload } from "@/components/site/itinerary-download";
import { Suspense } from "react";

export const revalidate = 120;

const getPackage = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("packages")
    .select("*, location:locations(slug, name), company:companies!inner(id, name, slug, status, is_sample, licence_verified, whatsapp, phone, logo_url, tagline, location:locations(name)), departures(id, start_date, end_date, seats_total, seats_left, price)")
    .eq("slug", slug)
    .eq("status", "published")
    .eq("company.status", "approved")
    .maybeSingle();
  // An embedded (data:) cover is served from its own short, cacheable address instead of inside the page.
  return data ? { ...data, cover_url: coverSrc(data.id, data.cover_url) } : data;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getPackage((await params).slug);
  if (!p) return { title: "Package not found" };
  return {
    title: `${p.title} — ${durationLabel(p.duration_days, p.duration_nights)}`,
    description: p.summary || toPlain(p.description, 155),
    alternates: canonicalAlt(`/packages/${p.slug}`),
    openGraph: { images: schemaImage(p.cover_url) ? [schemaImage(p.cover_url)!] : undefined },
    robots: p.is_sample ? { index: false } : undefined,
  };
}

export default async function PackagePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ dep?: string; reviewsPage?: string }> }) {
  const p = await getPackage((await params).slug);
  if (!p) notFound();
  if (p.description) void loadLinkTargets(); // Overlap link lookup with related content.
  const { dep, reviewsPage } = await searchParams;
  const reviewPage = Math.max(1, Math.floor(Number(reviewsPage)) || 1);
  const perPage = 10;
  const supabase = await createClient();
  const [{ data: rating }, { data: reviews, count: reviewTotal }, { data: coords }, { data: related }, { data: stars }] = await Promise.all([
    supabase.rpc("package_rating", { pid: p.id }),
    supabase.from("reviews").select("id, name, rating, title, body, created_at, reply, replied_at, photos", { count: "exact" }).eq("package_id", p.id).eq("status", "approved").order("created_at", { ascending: false }).order("id").range((reviewPage - 1) * perPage, reviewPage * perPage - 1),
    p.location_id ? supabase.rpc("location_coords", { lid: p.location_id }) : Promise.resolve({ data: [] }),
    // Similar trips: same place first, then same tour type.
    p.location?.slug ? supabase.rpc("search_packages_v2", { loc: p.location.slug, lim: 5 }) : supabase.rpc("search_packages_v2", { style: p.travel_style ?? null, lim: 5 }),
    supabase.from("reviews").select("rating").eq("package_id", p.id).eq("status", "approved").limit(2000),
  ]);
  // Paid row: other companies' sponsored tours (never this page's own tour)
  const { data: sponsoredRows } = await supabase.rpc("sponsored_packages", { exclude: p.id, lim: 4 });
  const sponsored = (sponsoredRows ?? []) as { id: string; slug: string; title: string; destination: string | null; duration_days: number; duration_nights: number; price_from: number | null; currency: string; cover_url: string | null; company_name: string }[];
  const departures = (p.departures ?? []) as Departure[];
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = departures.filter((d) => d.start_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const suits = (p.suits ?? []) as Suit[];
  const itinerary = (p.itinerary ?? []) as ItineraryDay[];
  const faqs = (p.faqs ?? []) as Faq[];
  const extras = (p.extras ?? []) as Extra[];
  const avg = rating?.[0]?.average ? Number(rating[0].average) : null;
  const reviewCount = Number(rating?.[0]?.reviews ?? 0);
  const liveDeal = p.deal_price && p.price_from && p.deal_price < p.price_from && (!p.deal_ends || p.deal_ends >= new Date().toISOString().slice(0, 10)) ? (p.deal_price as number) : null;
  const shownPrice = liveDeal ?? p.price_from;
  const point = (coords as { lat: number; lng: number }[] | null)?.[0];
  let others = withCovers(related as PackageResult[] | null).filter((x) => x.id !== p.id);
  if (others.length < 4) {
    const { data: more } = await supabase.rpc("search_packages_v2", { style: p.travel_style ?? null, lim: 6 });
    others = [...others, ...withCovers(more as PackageResult[] | null).filter((x) => x.id !== p.id && !others.some((o) => o.id === x.id))];
  }
  others = others.slice(0, 4);
  const url = `${siteUrl()}/packages/${p.slug}`;

  const meta: [typeof Clock, string, string | null][] = [
    [Clock, "Duration", durationLabel(p.duration_days, p.duration_nights)],
    [Users, "Max people", p.group_size_max ? String(p.group_size_max) : null],
    [UserRound, "Min age", p.min_age != null ? `${p.min_age}+` : null],
    [Compass, "Tour type", p.travel_style],
    [Languages, "Languages", p.languages?.length ? p.languages.join(", ") : null],
    [MapPin, "Destination", p.destination],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "@id": `${url}#trip`,
    name: p.title,
    description: p.summary ?? toPlain(p.description, 500),
    url,
    image: [...new Set([p.cover_url, ...(p.gallery ?? [])].map(schemaImage).filter(Boolean))],
    touristType: p.travel_style ?? undefined,
    itinerary: itinerary.length ? { "@type": "ItemList", itemListElement: itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title, description: d.text })) } : undefined,
    offers: p.price_from != null ? { "@type": "Offer", price: p.price_from, priceCurrency: p.currency, ...(p.booking_url ? { availability: "https://schema.org/InStock" } : {}), availability: upcoming.some((d) => d.seats_left > 0) ? "https://schema.org/InStock" : undefined, url } : undefined,
    provider: { "@type": "TravelAgency", name: p.company.name, url: `${siteUrl()}/companies/${p.company.slug}` },
  };

  const sectionList: [string, string][] = [
    ["overview", "Highlights"],
    ...(itinerary.length ? [["itinerary", "Itinerary"] as [string, string]] : []),
    ["included", "What’s included"],
    ["dates", "Dates"],
    ...(faqs.length || p.good_to_know.length ? [["faq", "Good to know"] as [string, string]] : []),
    ...(point ? [["map", "Map"] as [string, string]] : []),
    ["reviews", "Reviews"],
  ];
  const firstDate = upcoming.find((d) => d.seats_left > 0);
  const title = tripTitle(p.title, p.company.name);
  // Like SafariBookings: a per-day price makes trips of different lengths easy to compare.
  const perDay = p.price_from != null && p.duration_days > 1 ? Math.round(p.price_from / p.duration_days) : null;
  const pickupLines = (p.inclusions ?? []).filter((x: string) => /pick ?-?up|drop-?off|transfer/i.test(x));
  const starCounts = [5, 4, 3, 2, 1].map((k) => ({ k, n: ((stars ?? []) as { rating: number }[]).filter((r) => r.rating === k).length }));
  const ext: string | null = p.booking_url ?? null;
  const recommended = reviewCount >= 3 ? Math.round((starCounts.filter((x) => x.k >= 4).reduce((n, x) => n + x.n, 0) / reviewCount) * 100) : null;
  const featuredReview = !reviewPage || reviewPage === 1 ? [...(reviews ?? [])].filter((r) => r.rating >= 4).sort((a, b) => b.rating - a.rating || b.body.length - a.body.length)[0] : undefined;
  const wa = ext ? null : whatsappFor(p.company.whatsapp, p.company.phone);
  /** "Book" buttons: to the dates section, or straight to Viator for partner tours. */
  const bookProps = ext ? { href: ext, target: "_blank", rel: PARTNER_REL } : { href: "#dates" };
  const PriceCard = () => (
        <aside className="hidden min-w-0 self-start lg:sticky lg:top-[calc(var(--site-header-height)+76px)] lg:block">
          <div className="rounded-[28px] bg-white p-7 shadow-[0_24px_60px_-28px_#064a4240] ring-1 ring-sand-200">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-muted">{p.price_from != null ? "From" : "Price"}</p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-[40px] font-extrabold leading-none tracking-[-0.04em] text-ink">
              <span className={liveDeal ? "text-accent-600" : undefined}>{formatKes(shownPrice, p.currency)}</span> {p.price_from != null && <span className="text-sm font-semibold tracking-normal text-muted">per person</span>}
            </p>
            {liveDeal && <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm"><s className="text-muted">{formatKes(p.price_from, p.currency)}</s><span className="rounded-full bg-accent-50 px-2 py-0.5 text-xs font-bold text-accent-700">Deal · save {Math.round((1 - liveDeal / p.price_from) * 100)}%{p.deal_ends ? ` until ${formatDate(p.deal_ends)}` : ""}</span></p>}
            {!ext && upcoming.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-muted">Upcoming availability</p>
                <div className="flex flex-wrap gap-1.5">{upcoming.filter((d) => d.seats_left > 0).slice(0, 3).map((d) => <a key={d.id} href={`?dep=${d.id}#dates`} className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-800 ring-1 ring-brand-100 hover:bg-brand-100">{formatDate(d.start_date)}</a>)}</div>
              </div>
            )}
            {perDay && <p className="mt-2 text-sm text-muted">≈ {formatKes(perDay, p.currency)} per person per day</p>}
            <ul className="mt-5 space-y-3.5 border-t border-dashed border-sand-200 pt-5 text-[15px] font-semibold text-ink">
              <li className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100"><Clock className="size-4" /></span>{durationLabel(p.duration_days, p.duration_nights)}</li>
              {p.destination && <li className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100"><MapPin className="size-4" /></span>{p.destination}</li>}
              <li className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100"><CalendarDays className="size-4" /></span>{firstDate ? formatRange(firstDate.start_date, firstDate.end_date) : "Choose your own dates"}</li>
            </ul>
            <a {...bookProps} className="mt-6 flex h-[52px] items-center justify-center gap-2 rounded-full bg-brand-800 text-[15px] font-bold text-white transition hover:bg-brand-900">Book now <ArrowRight className="size-4" /></a>
            {!ext && <Link href={`/companies/${p.company.slug}#enquire`} className="mt-2.5 flex h-[50px] items-center justify-center rounded-full border-[1.5px] border-sand-200 text-[15px] font-bold text-ink transition hover:border-brand-500 hover:text-brand-700">Enquire about this trip</Link>}
            {itinerary.length > 0 && <Suspense><ItineraryDownload slug={p.slug} variant="outline" className="mt-2.5 h-[50px] w-full rounded-full border-transparent bg-accent-50 text-accent-700 hover:border-accent-200 hover:text-accent-700" label="Download PDF itinerary" /></Suspense>}
            {(p.company.phone || wa) && (
              <p className="mt-4 text-center text-sm text-muted">Questions? {p.company.phone ? <a href={`tel:${p.company.phone}`} className="font-bold text-ink underline underline-offset-2">Call {p.company.phone}</a> : <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="font-bold text-ink underline underline-offset-2">WhatsApp the operator</a>}</p>
            )}
          </div>
          <p className="mt-4 text-center text-sm text-muted">{ext ? "Instant confirmation · Secure booking on Viator" : "No booking fees · You pay the operator directly"}</p>
        </aside>
  );

  return (
    <div className="bg-sand pb-24 lg:pb-0">
      {!p.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Track view="package_view" package={p.id} />

      <div className="wrap pt-5">
        <Breadcrumbs className="mb-3" items={[{ href: "/packages", label: "Packages" }, ...(p.location?.slug ? [{ href: `/packages?loc=${p.location.slug}`, label: p.location.name }] : []), { label: title }]} />
        <PackageHero
          images={[p.cover_url ?? "", ...(p.gallery ?? [])]}
          title={p.title}
          videoUrl={p.video_url}
          overlay={
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                {p.travel_style && <span className="rounded-full bg-brand-100 px-3 py-1 text-brand-800">{p.travel_style}</span>}
                {p.featured && <span className="rounded-full bg-accent-100 px-3 py-1 text-accent-700">Featured</span>}
                {p.is_sample && <span className="rounded-full bg-[#fff0d8] px-3 py-1 text-[#825813]">Sample offer</span>}
                {liveDeal && <span className="rounded-full bg-accent-500 px-3 py-1 text-white">Deal · save {Math.round((1 - liveDeal / p.price_from) * 100)}%</span>}
                {recommended != null && recommended >= 80 && <span className="rounded-full bg-brand-100 px-3 py-1 text-brand-800">Recommended by {recommended}% of travellers</span>}
                <a href="#reviews" className="flex items-center gap-1 rounded-full bg-white px-3 py-1 text-ink ring-1 ring-sand-200 hover:ring-brand-300">
                  <Star className="size-3.5 fill-[#f4b400] text-[#f4b400]" /> {ext && p.external_rating ? `${Number(p.external_rating).toFixed(1)} · ${Number(p.external_reviews ?? 0).toLocaleString("en-KE")} reviews on Viator` : avg ? `${avg.toFixed(1)} · ${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}` : "No reviews yet"}
                </a>
              </div>
              <h1 className="break-words text-[clamp(30px,4.2vw,52px)] font-extrabold leading-[1.05] tracking-[-0.035em] text-ink">{title}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-muted">
                {p.destination && <><MapPin className="size-4 text-accent-500" /> {p.destination} <span className="mx-1 size-1 rounded-full bg-sand-200" /></>}
                <Clock className="size-4 text-brand-500" /> {durationLabel(p.duration_days, p.duration_nights)}
                <span className="mx-1 size-1 rounded-full bg-sand-200" />
                by <Link href={`/companies/${p.company.slug}`} className="font-bold text-brand-700 underline-offset-4 hover:underline">{p.company.name}</Link>
              </p>
              {p.summary && <p className="mt-3 max-w-[760px] text-[17px] leading-relaxed text-[#46564f]">{p.summary}</p>}
            </>
          }
          actions={<div className="flex flex-wrap items-center gap-3"><FavouriteButton kind="package" id={p.id} label className="h-11 rounded-full border border-sand-200 bg-white px-4 text-ink" /><ShareButtons url={url} title={p.title} /></div>}
          facts={
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
              {meta.filter(([, , value]) => value != null).map(([Icon, label, value]) => (
                <div key={label} className="flex min-w-0 items-start gap-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100"><Icon className="size-[18px]" /></span>
                  <div className="min-w-0"><dt className="text-xs text-muted">{label}</dt><dd className="break-words text-sm font-bold leading-snug text-ink">{value}</dd></div>
                </div>
              ))}
            </dl>
          }
        />
      </div>

      <JumpNav sections={sectionList} pills scrollControls className="bg-sand/95" />

      <div className="wrap grid items-start gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:py-14 xl:gap-14">
        <div className="min-w-0 space-y-14">
          {/* About */}
          <section id="overview" className="scroll-mt-40">
            <Kicker>About this tour</Kicker>
            <H2>Highlights</H2>
            <div className="rounded-[24px] bg-white p-6 ring-1 ring-sand-200 sm:p-8">
              <RichText html={await linkedHtml(cleanDescription(p.description, p.summary), { self: `/packages/${p.slug}`, avoid: [p.title], max: 3 })} className="text-[17px] leading-[1.75] text-[#3f4f49]" />
              {p.highlights.length > 0 && (
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {p.highlights.map((h: string) => (
                    <li key={h} className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-[15px] font-semibold text-ink">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand-600 ring-1 ring-brand-100"><Sparkles className="size-4" /></span>{h}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link href={`/companies/${p.company.slug}`} className="mt-4 flex items-center gap-4 rounded-[20px] bg-white p-4 ring-1 ring-sand-200 transition hover:ring-brand-300">
              <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-50 text-sm font-extrabold text-brand-700">
                {p.company.logo_url ? <Image src={p.company.logo_url} alt="" fill sizes="48px" className="object-cover" /> : p.company.name.slice(0, 2).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-muted">Run by</span>
                <strong className="block truncate text-ink">{p.company.name}</strong>
                <span className={cn("block text-xs font-bold", p.company.licence_verified ? "text-brand-700" : "text-muted")}>{p.company.licence_verified ? "✓ Licence checked" : (p.company.tagline ?? "Ask for their TRA licence before paying")}</span>
              </span>
              <span className="hidden text-sm font-bold text-brand-700 sm:block">View profile</span>
              <ArrowRight className="size-4 shrink-0 text-brand-700" />
            </Link>
          </section>

          {itinerary.length > 0 && (
            <section id="itinerary" className="scroll-mt-40">
              <Kicker>Day by day</Kicker>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <H2 className="mb-0">Your itinerary</H2>
                <Suspense><ItineraryDownload slug={p.slug} variant="outline" className="rounded-full" label="View &amp; download itinerary" /></Suspense>
              </div>
              <div className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200 sm:p-8">
                <Itinerary days={itinerary.map((d) => ({ ...d, title: dayTitle(d.title, d.day) }))} />
              </div>
            </section>
          )}

          {/* What's included, and what is not */}
          <section id="included" className="scroll-mt-40">
            <Kicker>Inclusions</Kicker>
            <H2>What’s included</H2>
            <div className="rounded-[24px] bg-white p-6 ring-1 ring-sand-200 sm:p-8">
              {p.inclusions?.length > 0 ? (
                <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {p.inclusions.map((x: string, i: number) => (
                    <li key={i} className="flex items-start gap-3 text-[15px] font-semibold leading-snug text-ink">
                      <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700"><Check className="size-3.5" /></span>{x}
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted">Ask the tour operator what is included in the price.</p>}
              {p.exclusions?.length > 0 && (
                <div className="mt-7 border-t border-dashed border-sand-200 pt-6">
                  <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.14em] text-muted">Not included</h3>
                  <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                    {p.exclusions.map((x: string, i: number) => (
                      <li key={i} className="flex items-start gap-3 text-[15px] font-semibold leading-snug text-ink">
                        <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-sand text-muted ring-1 ring-sand-200"><X className="size-3.5" /></span>{x}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {/* Meeting and pickup, from what the operator lists */}
            <div className="mt-4 flex gap-4 rounded-[24px] bg-white p-6 ring-1 ring-sand-200 sm:p-8">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-50 text-accent-600"><MapPin className="size-5" /></span>
              <div className="min-w-0">
                <h3 className="font-extrabold text-ink">Meeting and pickup</h3>
                {pickupLines.length ? (
                  <ul className="mt-1.5 space-y-1 text-[15px] text-muted">{pickupLines.map((x: string) => <li key={x}>{x}</li>)}</ul>
                ) : (
                  <p className="mt-1 text-[15px] text-muted">{ext ? "You get the meeting point and start time in your booking confirmation from Viator." : `${p.company.name} confirms the meeting point and start time when you book.`}{p.destination ? ` Trip area: ${p.destination}.` : ""}</p>
                )}
              </div>
            </div>
            {suits.length > 0 && (
              <div className="mt-4 rounded-[24px] bg-brand-800 p-6 text-white sm:p-8">
                <h3 className="mb-5 text-xl font-extrabold tracking-tight">Who this trip is perfect for</h3>
                <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                  {suits.map((x, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="mt-2 size-2 shrink-0 rounded-full bg-accent-400" />
                      <span><strong className="block font-bold">{x.title}</strong>{x.text && <span className="mt-0.5 block text-[15px] leading-relaxed text-white/80">{x.text}</span>}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

        </div>
        <PriceCard />
      </div>

      <section id="dates" className="wrap scroll-mt-40 pb-4">
        <Kicker>Availability</Kicker>
        <H2>{ext ? "Check availability & book" : "Dates & booking"}</H2>
        {ext ? <PartnerBookCard href={ext} price={p.price_from} currency={p.currency} rating={p.external_rating != null ? Number(p.external_rating) : null} reviews={p.external_reviews} cancellation={p.good_to_know.find((g: string) => /cancel/i.test(g)) ?? null} pickup={p.inclusions.some((i: string) => /pickup|pick-up/i.test(i))} /> : <BookTourCard
          coverUrl={p.cover_url} destination={p.destination} duration={durationLabel(p.duration_days, p.duration_nights)} days={p.duration_days} packageId={p.id} title={title} url={url} companyId={p.company.id} companyName={p.company.name} isSample={p.is_sample}
          whatsapp={whatsappFor(p.company.whatsapp, p.company.phone)} siteWhatsapp={waNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) ?? waNumber(CONTACT_PHONE)} currency={p.currency} adultPrice={p.price_from} youthPrice={p.youth_price} childPrice={p.child_price}
          minAge={p.min_age} groupSizeMax={p.group_size_max} extras={extras} departures={departures} initialDeparture={dep}
          operator={{ name: p.company.name, slug: p.company.slug, tagline: p.company.tagline, logo: p.company.logo_url }}
        />}
      </section>

      <div className="wrap grid items-start gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:py-14 xl:gap-14">
        <div className="min-w-0 space-y-14">
          {(faqs.length > 0 || p.good_to_know.length > 0) && (
            <section id="faq" className="scroll-mt-40">
              <Kicker>Before you go</Kicker>
              <H2>Good to know</H2>
              {p.good_to_know.length > 0 && (
                <ul className="mb-4 grid gap-3 sm:grid-cols-2">
                  {p.good_to_know.map((g: string) => (
                    <li key={g} className="flex gap-3 rounded-2xl bg-white p-4 text-[15px] leading-relaxed ring-1 ring-sand-200">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-50 text-accent-600"><CircleAlert className="size-4" /></span>{g}
                    </li>
                  ))}
                </ul>
              )}
              {faqs.length > 0 && (
                <div className="divide-y divide-sand-200 rounded-[24px] bg-white px-6 ring-1 ring-sand-200">
                  {faqs.map((f, i) => (
                    <details key={f.q} open={i === 0} className="group py-5">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-ink after:grid after:size-7 after:shrink-0 after:place-items-center after:rounded-full after:bg-brand-50 after:text-lg after:leading-none after:text-brand-700 after:content-['+'] group-open:after:content-['−']">{f.q}</summary>
                      <p className="mt-3 text-[15px] leading-relaxed text-muted">{f.a}</p>
                    </details>
                  ))}
                </div>
              )}
              <p className="mt-4 flex items-start gap-2.5 text-sm text-muted"><ShieldCheck className="size-5 shrink-0 text-brand-600" /> <span>Check the company’s tourism licence with the <a className="font-bold text-brand-700 underline" href="https://www.tra.go.ke/" target="_blank" rel="noopener">Tourism Regulatory Authority</a> before paying.</span></p>
            </section>
          )}

          {point && (
            <section id="map" className="scroll-mt-40">
              <Kicker>Where you’ll go</Kicker>
              <H2>Tour map</H2>
              <div className="overflow-hidden rounded-[24px] ring-1 ring-sand-200">
                <DirectoryMap height={340} points={[{ id: p.id, lat: point.lat, lng: point.lng, title: p.destination ?? p.title, subtitle: p.title }]} />
              </div>
            </section>
          )}

          <section id="reviews" className="scroll-mt-40">
            <Kicker>Traveller reviews</Kicker>
            <H2>Reviews</H2>
            {ext && p.external_rating != null && (
              // Partner tours: Viator's own rating and count, with a link to read the reviews there.
              // The review texts stay on Viator (they belong to its travellers), and are not marked up as ours.
              <div className="mb-4 flex flex-wrap items-center gap-5 rounded-[24px] bg-white p-6 ring-1 ring-sand-200 sm:p-8">
                <div>
                  <p className="text-5xl font-extrabold tracking-[-0.04em] text-ink">{Number(p.external_rating).toFixed(1)}<span className="text-base font-semibold text-muted"> / 5</span></p>
                  <div className="mt-1 flex gap-0.5">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={cn("size-5", Number(p.external_rating) >= k - 0.25 ? "fill-[#f4b400] text-[#f4b400]" : "text-sand-200")} />)}</div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">{Number(p.external_reviews ?? 0).toLocaleString("en-KE")} traveller reviews on Viator</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">Rated by travellers who booked this tour through Viator, a Tripadvisor company. Read what they said, with photos, before you book.</p>
                </div>
                <a href={`${ext}#reviews`} target="_blank" rel={PARTNER_REL} className="inline-flex h-12 items-center gap-2 rounded-full bg-accent-500 px-5 text-sm font-bold text-white hover:bg-accent-600">Read all reviews <ArrowRight className="size-4" /></a>
              </div>
            )}
            {ext && <p className="mb-2 text-sm font-bold text-ink">Reviews on Tour Companies in Kenya</p>}
            <div className="grid gap-4 rounded-[24px] bg-white p-6 ring-1 ring-sand-200 sm:grid-cols-[200px_minmax(0,1fr)] sm:p-8">
              <div>
                {avg ? <p className="text-5xl font-extrabold tracking-[-0.04em] text-ink">{avg.toFixed(1)}<span className="text-base font-semibold text-muted"> / 5</span></p> : <p className="text-2xl font-extrabold tracking-tight text-ink">{ext ? "Been on this tour?" : "Be the first to review"}</p>}
                <div className="mt-1 flex gap-0.5">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={cn("size-5", avg && avg >= k - 0.25 ? "fill-[#f4b400] text-[#f4b400]" : "text-sand-200")} />)}</div>
                <p className="mt-1 text-sm text-muted">{reviewCount ? `${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}` : "No reviews yet"}</p>
              </div>
              {/* Rating breakdown, as SafariBookings shows on every operator */}
              <ul className="space-y-1.5 self-center">
                {starCounts.map(({ k, n: c }) => (
                  <li key={k} className="flex items-center gap-3 text-sm">
                    <span className="w-12 shrink-0 text-muted">{k} star</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-sand"><span className="block h-full rounded-full bg-accent-500" style={{ width: `${reviewCount ? (c / reviewCount) * 100 : 0}%` }} /></span>
                    <span className="w-6 shrink-0 text-right font-semibold tabular-nums">{c}</span>
                  </li>
                ))}
              </ul>
            </div>
            {featuredReview && (reviews?.length ?? 0) > 1 && (
              <figure className="mt-4 rounded-[24px] bg-brand-800 p-6 text-white sm:p-8">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand-200">Featured review</p>
                <span className="mt-2 flex gap-0.5">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={cn("size-4", featuredReview.rating >= k ? "fill-[#f4b400] text-[#f4b400]" : "text-white/30")} />)}</span>
                {featuredReview.title && <p className="mt-3 text-lg font-extrabold">{featuredReview.title}</p>}
                <blockquote className="mt-1 line-clamp-5 whitespace-pre-line text-[15px] leading-relaxed text-white/85">{featuredReview.body}</blockquote>
                <figcaption className="mt-3 text-sm font-bold">{featuredReview.name} <span className="font-normal text-white/70">· {formatDate(featuredReview.created_at.slice(0, 10))}</span></figcaption>
              </figure>
            )}
            {reviews && reviews.length > 0 && (
              <ul className="mt-4 space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-[20px] bg-white p-5 ring-1 ring-sand-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">{r.name.slice(0, 1).toUpperCase()}</span><span><strong className="block text-sm">{r.name}</strong><span className="text-xs text-muted">{formatDate(r.created_at.slice(0, 10))}</span></span></span>
                      <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={cn("size-4", r.rating >= k ? "fill-[#f4b400] text-[#f4b400]" : "text-sand-200")} />)}</span>
                    </div>
                    {r.title && <p className="mt-3 font-bold">{r.title}</p>}
                    <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed text-[#46564d]">{r.body}</p>
                    {(r.photos ?? []).length > 0 && (
                      <div className="mt-3 flex gap-2">
                        {(r.photos as string[]).map((src) => <a key={src} href={src} target="_blank" rel="noopener" className="relative block size-20 overflow-hidden rounded-xl bg-sand ring-1 ring-sand-200"><Image src={src} alt={`Photo by ${r.name}`} fill sizes="80px" className="object-cover" /></a>)}
                      </div>
                    )}
                    {r.reply && (
                      <div className="mt-4 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
                        <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-brand-700">Reply from {p.company.name}{r.replied_at ? ` · ${formatDate(r.replied_at.slice(0, 10))}` : ""}</p>
                        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#46564d]">{r.reply}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <PageLinks page={reviewPage} pages={Math.ceil((reviewTotal ?? 0) / perPage)} href={({ page }) => {
              const params = new URLSearchParams();
              if (dep) params.set("dep", dep);
              if (page) params.set("reviewsPage", page);
              return `/packages/${p.slug}${params.size ? `?${params}` : ""}#reviews`;
            }} />
            <div className="mt-4 rounded-[24px] bg-white p-6 ring-1 ring-sand-200">
              {p.is_sample ? <p className="text-sm text-muted">Reviews are switched off on sample offers.</p> : <ReviewForm packageId={p.id} />}
            </div>
          </section>
        </div>

        <aside className="hidden self-start lg:sticky lg:top-[calc(var(--site-header-height)+76px)] lg:block">
          <div className="rounded-[28px] bg-brand-800 p-7 text-white">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-200">Ready to go?</p>
            <p className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">{title}</p>
            <p className="mt-1 text-sm text-white/75">From {formatKes(shownPrice, p.currency)} per person</p>
            <a {...bookProps} className="mt-5 flex h-[50px] items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold text-brand-900 hover:bg-brand-50">{ext ? "Check availability" : "Choose your dates"} <ArrowRight className="size-4" /></a>
            {!ext && <Link href={`/companies/${p.company.slug}#enquire`} className="mt-2.5 flex h-[50px] items-center justify-center rounded-full border-[1.5px] border-white/30 text-[15px] font-bold text-white hover:border-white">Ask {p.company.name}</Link>}
          </div>
        </aside>
      </div>


      {sponsored.length > 0 && (
        <section className="wrap pb-12">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div><Kicker>Sponsored</Kicker><H2 className="mb-0">Sponsored tours</H2></div>
            <span className="shrink-0 rounded-full bg-[#fff4d9] px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#8a5a00]">Ad</span>
          </div>
          <div className="phone-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {sponsored.map((x) => (
              <Link key={x.id} href={`/packages/${x.slug}`} className="group overflow-hidden rounded-[22px] bg-white ring-1 ring-sand-200 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-26px_#064a4259]">
                <div className="relative aspect-[16/10] bg-brand-800">
                  {x.cover_url && <Image src={x.cover_url} unoptimized={isPrebuiltImage(x.cover_url)} alt={x.title} fill sizes="(max-width:639px) 100vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" />}
                  <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-ink">{durationLabel(x.duration_days, x.duration_nights)}</span>
                </div>
                <div className="p-4">
                  <p className="line-clamp-2 font-extrabold leading-snug text-ink group-hover:text-brand-700">{x.title}</p>
                  <p className="mt-1 truncate text-xs text-muted">By {x.company_name}{x.destination ? ` · ${x.destination}` : ""}</p>
                  <p className="mt-2 text-sm font-extrabold text-ink">From {formatKes(x.price_from, x.currency)}</p>
                </div>
              </Link>
            ))}
          </div>
          {!ext && <p className="mt-3 text-xs text-muted">Run a tour company? <Link href="/dashboard/company/packages" className="font-bold text-brand-700 underline">Sponsor your tour here</Link> from KSh 1,000 a week.</p>}
        </section>
      )}

      {others.length > 0 && (
        <section className="border-t border-sand-200 bg-white py-14">
          <div className="wrap">
            <Kicker>You may also like</Kicker>
            <H2>Similar trips</H2>
            <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-4">{others.map((o) => <PackageCard key={o.id} p={o} />)}</div>
            {/* Compare at a glance: this trip and three similar ones side by side */}
            <div className="mt-10 overflow-x-auto rounded-[24px] ring-1 ring-sand-200">
              <table className="w-full min-w-[640px] text-sm">
                <caption className="bg-sand px-5 py-3 text-left font-extrabold text-ink">Compare similar experiences</caption>
                <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="px-5 py-3">Trip</th><th className="px-3 py-3">From</th><th className="px-3 py-3">Duration</th><th className="px-3 py-3">Rating</th><th className="px-3 py-3">Pickup</th><th className="px-3 py-3">Free cancellation</th></tr></thead>
                <tbody>
                  {[{ id: p.id, slug: p.slug, title, price: shownPrice, currency: p.currency, d: p.duration_days, n: p.duration_nights, rating: ext && p.external_rating ? Number(p.external_rating) : avg, pickup: pickupLines.length > 0, free: p.good_to_know.some((g: string) => /free cancellation/i.test(g)), current: true },
                    ...others.slice(0, 3).map((o) => ({ id: o.id, slug: o.slug, title: tripTitle(o.title, o.company_name), price: o.deal_price ?? o.price_from, currency: o.currency, d: o.duration_days, n: o.duration_nights, rating: (o.own_reviews ?? 0) >= 3 ? Number(o.own_rating) : o.external_rating ? Number(o.external_rating) : null, pickup: !!o.pickup, free: !!o.free_cancel, current: false })),
                  ].map((r) => (
                    <tr key={r.id} className={cn("border-t border-sand-200", r.current && "bg-brand-50/60")}>
                      <td className="px-5 py-3 font-bold">{r.current ? <span>{r.title} <span className="ml-1 rounded-full bg-brand-100 px-2 py-0.5 text-[11px] text-brand-800">This trip</span></span> : <Link href={`/packages/${r.slug}`} className="hover:text-brand-700">{r.title}</Link>}</td>
                      <td className="px-3 py-3 font-semibold">{formatKes(r.price, r.currency)}</td>
                      <td className="px-3 py-3">{durationLabel(r.d, r.n)}</td>
                      <td className="px-3 py-3">{r.rating ? <span className="inline-flex items-center gap-1"><Star className="size-3.5 fill-[#f4b400] text-[#f4b400]" />{r.rating.toFixed(1)}</span> : "–"}</td>
                      <td className="px-3 py-3">{r.pickup ? <Check className="size-4 text-brand-600" /> : "–"}</td>
                      <td className="px-3 py-3">{r.free ? <Check className="size-4 text-brand-600" /> : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
      <RememberView item={{ slug: p.slug, title, cover: p.cover_url, price: shownPrice, currency: p.currency, days: p.duration_days, nights: p.duration_nights }} />

      <div data-bottom-cta className="pb-safe fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-sand-200 bg-white px-4 pt-3 shadow-[0_-8px_24px_-12px_#0003] lg:hidden">
        <div>
          <p className="text-xs text-muted">{p.price_from != null ? "From, per person" : "Price"}</p>
          <p className={cn("text-xl font-extrabold leading-tight", liveDeal ? "text-accent-600" : "text-ink")}>{formatKes(shownPrice, p.currency)}</p>
        </div>
        <span className="flex items-center gap-2">
          {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, I'm interested in "${title}" (${url})`)}`} target="_blank" rel="noopener" aria-label="Ask on WhatsApp" className="grid size-12 place-items-center rounded-full border border-sand-200 text-[#128c4a]"><WhatsAppIcon className="size-5" /></a>}
          <a {...bookProps} className="flex h-12 items-center gap-1.5 rounded-full bg-brand-800 px-5 text-sm font-bold text-white">Book now <ArrowRight className="size-4" /></a>
        </span>
      </div>
    </div>
  );
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.16em] text-ink before:h-0.5 before:w-7 before:rounded-full before:bg-accent-500 before:content-['']">{children}</p>;
}

function H2({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("mb-5 text-[clamp(28px,3vw,40px)] font-extrabold leading-tight tracking-[-0.035em] text-ink", className)}>{children}</h2>;
}

/** Drops import notes ("Source: …", "Cover image source: …") and a first paragraph that only repeats the summary. */
function cleanDescription(html: string | null, summary: string | null) {
  const plain = (x: string) => x.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  const sum = plain(summary ?? "");
  const paras = (html ?? "").split(/(?=<p[\s>])/i);
  return paras.filter((para) => { const t = plain(para); return t && !/^(cover image )?source:/i.test(t) && t !== sum; }).join("");
}
