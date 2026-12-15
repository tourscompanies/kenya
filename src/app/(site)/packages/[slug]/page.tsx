import { PageLinks } from "@/components/site/page-links";
import { Track } from "@/components/site/track";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowRight, CalendarDays, Check, Clock, Compass, Languages, MapPin, MessageCircle, ShieldCheck, Sparkles, Star, UserRound, Users, X } from "@/lib/icons";
import { PackageHero } from "@/components/site/package-hero";
import { JumpNav } from "@/components/site/jump-nav";
import { BookTourCard } from "@/components/site/book-tour-card";
import { Itinerary } from "@/components/site/itinerary";
import { ShareButtons } from "@/components/site/share-buttons";
import { ReviewForm } from "@/components/site/review-form";
import { PackageCard } from "@/components/site/package-card";
import { DirectoryMap } from "@/components/site/map";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import type { Departure, Extra, Faq, ItineraryDay, PackageResult, Suit } from "@/lib/types";
import { cn, durationLabel, formatDate, formatKes, formatRange, siteUrl, whatsappFor, canonicalAlt, tripTitle } from "@/lib/utils";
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
  return data;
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
  const [{ data: rating }, { data: reviews, count: reviewTotal }, { data: coords }, { data: related }] = await Promise.all([
    supabase.rpc("package_rating", { pid: p.id }),
    supabase.from("reviews").select("id, name, rating, title, body, created_at", { count: "exact" }).eq("package_id", p.id).eq("status", "approved").order("created_at", { ascending: false }).order("id").range((reviewPage - 1) * perPage, reviewPage * perPage - 1),
    p.location_id ? supabase.rpc("location_coords", { lid: p.location_id }) : Promise.resolve({ data: [] }),
    // Similar trips: same place first, then same tour type.
    p.location?.slug ? supabase.rpc("search_packages", { loc: p.location.slug, lim: 5 }) : supabase.rpc("search_packages", { style: p.travel_style ?? null, lim: 5 }),
  ]);
  const departures = (p.departures ?? []) as Departure[];
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = departures.filter((d) => d.start_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const suits = (p.suits ?? []) as Suit[];
  const itinerary = (p.itinerary ?? []) as ItineraryDay[];
  const faqs = (p.faqs ?? []) as Faq[];
  const extras = (p.extras ?? []) as Extra[];
  const avg = rating?.[0]?.average ? Number(rating[0].average) : null;
  const reviewCount = Number(rating?.[0]?.reviews ?? 0);
  const point = (coords as { lat: number; lng: number }[] | null)?.[0];
  let others = ((related ?? []) as PackageResult[]).filter((x) => x.id !== p.id);
  if (others.length < 4) {
    const { data: more } = await supabase.rpc("search_packages", { style: p.travel_style ?? null, lim: 6 });
    others = [...others, ...((more ?? []) as PackageResult[]).filter((x) => x.id !== p.id && !others.some((o) => o.id === x.id))];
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
    offers: p.price_from != null ? { "@type": "Offer", price: p.price_from, priceCurrency: p.currency, availability: upcoming.some((d) => d.seats_left > 0) ? "https://schema.org/InStock" : undefined, url } : undefined,
    provider: { "@type": "TravelAgency", name: p.company.name, url: `${siteUrl()}/companies/${p.company.slug}` },
  };

  const sectionList: [string, string][] = [
    ["overview", "Highlights"],
    ...(itinerary.length ? [["itinerary", "Itinerary"] as [string, string]] : []),
    ["included", "What’s included"],
    ...(point ? [["map", "Map"] as [string, string]] : []),
    ...(faqs.length || p.good_to_know.length ? [["faq", "FAQ"] as [string, string]] : []),
    ["dates", "Dates & booking"], ["reviews", "Reviews"],
  ];
  let n = 0;
  const num = () => String(++n).padStart(2, "0");
  const firstDate = upcoming.find((d) => d.seats_left > 0);
  const highlightIcons = [MapPin, Compass, Sparkles, Users, Star, Clock];

  return (
    <div className="bg-[#f1f0e8] pb-24 lg:pb-0">
      {!p.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Track view="package_view" package={p.id} />

      <div className="wrap pt-5">
        <Breadcrumbs className="mb-3" items={[{ href: "/packages", label: "Packages" }, ...(p.location?.slug ? [{ href: `/packages?loc=${p.location.slug}`, label: p.location.name }] : []), { label: tripTitle(p.title, p.company.name) }]} />
        <PackageHero
          images={[p.cover_url ?? "", ...(p.gallery ?? [])]}
          title={p.title}
          videoUrl={p.video_url}
          overlay={
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                {p.featured && <span className="rounded-md bg-brand px-2.5 py-1 uppercase tracking-wider">Featured</span>}
                {p.is_sample && <span className="rounded-md bg-[#fff0d8] px-2.5 py-1 uppercase tracking-wider text-[#825813]">Sample offer</span>}
                {avg ? (
                  <a href="#reviews" className="flex items-center gap-1 rounded-full bg-brand-mint px-3 py-1 text-brand-deep"><Star className="size-3.5 fill-[#f4b400] text-[#f4b400]" /> {avg.toFixed(1)} · {reviewCount} {reviewCount === 1 ? "review" : "reviews"}</a>
                ) : (
                  <a href="#reviews" className="rounded-full bg-[#edf0e8] px-3 py-1 text-[#405848] hover:bg-brand-mint">No reviews yet</a>
                )}
              </div>
              <h1 className="break-words text-[clamp(27px,4vw,48px)] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#20382a]">{tripTitle(p.title, p.company.name)}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                {p.destination && <><MapPin className="size-4" /> {p.destination} <span className="mx-1 size-1 rounded-full bg-[#a8b6a8]" /></>}
                By <Link href={`/companies/${p.company.slug}`} className="font-bold text-brand-deep underline-offset-4 hover:underline">{p.company.name}</Link>
              </p>
              {p.summary && <p className="mt-3 max-w-[760px] text-[16px] leading-relaxed text-[#526458] md:text-base">{p.summary}</p>}
            </>
          }
          actions={<div className="flex flex-wrap items-center gap-3"><FavouriteButton kind="package" id={p.id} label className="h-10 rounded-full border border-line px-4 text-ink" /><ShareButtons url={url} title={p.title} /></div>}
          facts={
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
              {meta.filter(([, , value]) => value != null).map(([Icon, label, value]) => (
                <div key={label} className="flex min-w-0 items-start gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#e3f4f1] text-brand"><Icon className="size-5" /></span>
                  <div className="min-w-0"><dt className="text-xs text-muted">{label}</dt><dd className="break-words text-sm font-bold leading-snug">{value}</dd></div>
                </div>
              ))}
            </dl>
          }
        />
      </div>

      <JumpNav sections={sectionList} pills scrollControls />

      <div className="wrap grid items-start gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
        <div className="min-w-0 space-y-8">
          <Link href={`/companies/${p.company.slug}`} className="flex items-center gap-4 rounded-2xl border border-[#dedfd5] bg-white p-4 transition hover:border-brand">
            <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-mint text-sm font-extrabold text-brand-deep">
              {p.company.logo_url ? <Image src={p.company.logo_url} alt="" fill sizes="48px" className="object-cover" /> : p.company.name.slice(0, 2).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted">Run by</span>
              <strong className="block truncate">{p.company.name}</strong>
              <span className={cn("block text-xs font-bold", p.company.licence_verified ? "text-brand-deep" : "text-muted")}>{p.company.licence_verified ? "✓ Licence checked" : (p.company.tagline ?? "Ask for their TRA licence before paying")}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted" />
          </Link>
          <Panel id="overview" num={num()} kicker="About this tour" title="Overview">
            <RichText html={await linkedHtml(p.description, { self: `/packages/${p.slug}`, avoid: [p.title], max: 3 })} className="text-[16px] leading-[1.8] text-[#3f5146] md:text-[17px]" />
            {p.highlights.length > 0 && (
              <>
                <h3 className="mb-3 mt-7 text-base font-extrabold">Trip highlights</h3>
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {p.highlights.map((h: string, i: number) => {
                    const I = highlightIcons[i % highlightIcons.length];
                    return <li key={h} className="flex flex-col gap-2.5 rounded-2xl bg-[#e9f6f3] p-4 text-sm font-bold"><I className="size-5 text-brand" />{h}</li>;
                  })}
                </ul>
              </>
            )}
          </Panel>

          {itinerary.length > 0 && (
            <Panel id="itinerary" num={num()} kicker="Day by day" title="Itinerary">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f7f6f2] p-3 sm:p-4">
                <p className="text-sm text-muted"><strong className="block text-ink">Take this plan with you</strong>A designed PDF of every day, inclusions and the operator’s contacts. Free with a traveller account.</p>
                <Suspense><ItineraryDownload slug={p.slug} /></Suspense>
              </div>
              <Itinerary days={itinerary.map((d) => ({ ...d, title: dayTitle(d.title, d.day) }))} />
            </Panel>
          )}

          <Panel id="included" num={num()} kicker="Inclusions" title="What’s included">
            <div className="rounded-[24px] border border-[#dedfd5] bg-white p-5 shadow-[0_5px_20px_#193c2510] sm:p-8">
              {p.inclusions?.length > 0 ? <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {p.inclusions.map((x: string, i: number) => <li key={i} className="flex items-start gap-2.5 text-sm font-medium leading-relaxed"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-mint text-brand-deep"><Check className="size-3.5" /></span>{x}</li>)}
              </ul> : <p className="text-sm text-muted">Ask the tour operator what is included in the price.</p>}
              {p.exclusions?.length > 0 && <div className="mt-6 border-t border-dashed border-line pt-5">
                <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-muted">Not included</h3>
                <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">{p.exclusions.map((x: string, i: number) => <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#fceee7] text-accent"><X className="size-3.5" /></span>{x}</li>)}</ul>
              </div>}
            </div>
            {suits.length > 0 && (
              <div className="mt-4 rounded-[22px] bg-[#254b36] p-5 text-white sm:p-7">
                <h3 className="mb-5 text-xl font-extrabold">Who this trip is perfect for</h3>
                <div className="grid gap-5 sm:grid-cols-2">
                  {suits.map((s, i) => <div key={i}><p className="flex items-start gap-2 text-sm font-bold"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#ffb18d]" />{s.title}</p>{s.text && <p className="ml-3.5 mt-1 text-[14px] leading-relaxed text-white/85">{s.text}</p>}</div>)}
                </div>
              </div>
            )}
          </Panel>

          {point && (
            <Panel id="map" num={num()} kicker="Where you’ll go" title="Tour map">
              <div className="overflow-hidden rounded-2xl border border-line">
                <DirectoryMap height={340} points={[{ id: p.id, lat: point.lat, lng: point.lng, title: p.destination ?? p.title, subtitle: p.title }]} />
              </div>
            </Panel>
          )}

          {(faqs.length > 0 || p.good_to_know.length > 0) && (
            <Panel id="faq" num={num()} kicker="Before you go" title="Good to know & FAQ">
              {p.good_to_know.length > 0 && (
                <ul className="mb-4 space-y-2.5 rounded-2xl bg-[#e9f6f3] p-5">
                  {p.good_to_know.map((g: string) => <li key={g} className="flex gap-3 text-sm"><span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-white text-brand"><Check className="size-3.5" /></span>{g}</li>)}
                </ul>
              )}
              <div className="divide-y divide-line">
                {faqs.map((f, i) => (
                  <details key={f.q} open={i === 0} className="group py-4">
                    <summary className="flex cursor-pointer list-none justify-between gap-4 font-bold after:text-xl after:leading-none after:text-brand after:content-['+'] group-open:after:content-['−']">{f.q}</summary>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted">{f.a}</p>
                  </details>
                ))}
              </div>
              <p className="mt-5 flex items-start gap-2.5 text-[14px] text-muted"><ShieldCheck className="size-5 shrink-0 text-brand" /> <span>Check the company’s tourism licence with the <a className="font-bold text-brand underline" href="https://www.tra.go.ke/" target="_blank" rel="noopener">Tourism Regulatory Authority</a> before paying.</span></p>
            </Panel>
          )}

          <Panel id="reviews" num={num()} kicker="Traveller reviews" title="Reviews">
            <div className="mb-5 flex flex-wrap items-center gap-6 rounded-2xl bg-[#e9f6f3] p-5">
              <p className="text-5xl font-extrabold tracking-[-0.04em] text-brand">{avg ? avg.toFixed(1) : "—"}<span className="text-base font-semibold text-muted"> / 5</span></p>
              <div>
                <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={cn("size-5", avg && avg >= k - 0.25 ? "fill-[#f4b400] text-[#f4b400]" : "text-[#cfd6cf]")} />)}</div>
                <p className="mt-1 text-sm font-semibold">{reviewCount ? `${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}` : "No reviews yet."}</p>
              </div>
            </div>
            {reviews && reviews.length > 0 && (
              <ul className="mb-6 space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-2xl border border-line p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-white">{r.name.slice(0, 1).toUpperCase()}</span><span><strong className="block text-sm">{r.name}</strong><span className="text-xs text-muted">{formatDate(r.created_at.slice(0, 10))}</span></span></span>
                      <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={cn("size-4", r.rating >= k ? "fill-[#f4b400] text-[#f4b400]" : "text-[#cfd6cf]")} />)}</span>
                    </div>
                    {r.title && <p className="mt-3 font-bold">{r.title}</p>}
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-[#46564d]">{r.body}</p>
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
            {p.is_sample ? <p className="text-sm text-muted">Reviews are switched off on sample offers.</p> : <ReviewForm packageId={p.id} />}
          </Panel>
        </div>

        <aside className="hidden min-w-0 self-start lg:sticky lg:top-[calc(var(--site-header-height)+68px)] lg:block">
          <div className="rounded-[24px] border border-[#dedfd5] bg-white p-6 shadow-[0_14px_36px_#075e5314]">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{p.price_from != null ? "From" : "Price"}</p>
            <p className="mt-1 text-[36px] font-extrabold leading-tight tracking-tight text-[#213b2b]">{formatKes(p.price_from, p.currency)} {p.price_from != null && <span className="text-xs font-medium tracking-normal text-muted">per adult</span>}</p>
            <div className="mt-5 space-y-3 border-t border-line pt-5 text-sm font-medium">
              <p className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-mint text-brand"><Clock className="size-4" /></span>{durationLabel(p.duration_days, p.duration_nights)}</p>
              {p.destination && <p className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-mint text-brand"><MapPin className="size-4" /></span>{p.destination}</p>}
              {firstDate && <p className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-mint text-brand"><CalendarDays className="size-4" /></span>{formatRange(firstDate.start_date, firstDate.end_date)}</p>}
            </div>
            <a href="#dates" className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#315e43] px-4 text-sm font-bold text-white hover:bg-brand-deep">Choose dates <ArrowRight className="size-4" /></a>
            <Link href={`/companies/${p.company.slug}#enquire`} className="mt-2.5 flex min-h-11 items-center justify-center rounded-full border border-[#d9ddcf] px-4 text-sm font-semibold hover:border-brand">Enquire about this trip</Link>
            {itinerary.length > 0 && <Suspense><ItineraryDownload slug={p.slug} variant="outline" className="mt-2.5 w-full rounded-full" label="Download PDF itinerary" /></Suspense>}
            <p className="mt-4 text-center text-xs text-muted">Operated by <Link href={`/companies/${p.company.slug}`} className="font-bold text-brand hover:underline">{p.company.name}</Link></p>
          </div>
        </aside>
      </div>
      <section id="dates" className="wrap scroll-mt-40 pb-12">
        <SectionTitle kicker="Availability" title="Dates & booking" />
        <BookTourCard
            coverUrl={p.cover_url} destination={p.destination} duration={durationLabel(p.duration_days, p.duration_nights)} packageId={p.id} title={p.title} url={url} companyId={p.company.id} companyName={p.company.name} isSample={p.is_sample}
            whatsapp={whatsappFor(p.company.whatsapp, p.company.phone)} currency={p.currency} adultPrice={p.price_from} youthPrice={p.youth_price} childPrice={p.child_price}
            minAge={p.min_age} groupSizeMax={p.group_size_max} extras={extras} departures={departures} initialDeparture={dep}
            operator={{ name: p.company.name, slug: p.company.slug, tagline: p.company.tagline, logo: p.company.logo_url }}
          />
      </section>


      {others.length > 0 && (
        <section className="border-t border-line bg-white py-12">
          <div className="wrap">
            <SectionTitle kicker="You may also like" title="Explore other options" />
            <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-4">{others.map((o) => <PackageCard key={o.id} p={o} />)}</div>
          </div>
        </section>
      )}

      <div data-bottom-cta className="pb-safe fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-line bg-white px-4 pt-3 shadow-[0_-8px_24px_-12px_#0003] lg:hidden">
        <div>
          <p className="text-xs text-muted">{p.price_from != null ? "From, per adult" : "Price"}</p>
          <p className="text-xl font-extrabold leading-tight text-accent">{formatKes(p.price_from, p.currency)}</p>
        </div>
        <span className="flex items-center gap-2">
          {whatsappFor(p.company.whatsapp, p.company.phone) && <a href={`https://wa.me/${whatsappFor(p.company.whatsapp, p.company.phone)}?text=${encodeURIComponent(`Hi, I'm interested in "${p.title}" (${url})`)}`} target="_blank" rel="noopener" aria-label="Ask on WhatsApp" className="grid size-12 place-items-center rounded-xl border border-line text-[#128c4a]"><MessageCircle className="size-5" /></a>}
          <a href="#dates" className="flex h-12 items-center rounded-xl bg-brand px-5 text-sm font-bold text-white">{firstDate ? "View dates" : "Request to book"}</a>
        </span>
      </div>
    </div>
  );
}

function Panel({ id, kicker, title, children }: { id: string; num: string; kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-40">
      <h2 className="mb-4 text-[clamp(22px,2.4vw,28px)] font-extrabold leading-tight tracking-[-0.02em] text-[#20382a]"><span className="sr-only">{kicker}: </span>{title}</h2>
      {id === "included" ? children : <div className="rounded-[20px] border border-[#e4e1d8] bg-white p-5 sm:p-7">{children}</div>}
    </section>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-5">
      <span className="flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#3d5748] before:h-0.5 before:w-6 before:bg-accent before:content-['']">{kicker}</span>
      <h2 className="mt-2 text-[clamp(26px,3vw,36px)] font-extrabold">{title}</h2>
    </div>
  );
}
