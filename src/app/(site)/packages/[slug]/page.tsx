import { Track } from "@/components/site/track";
import { FavouriteButton } from "@/components/site/favourite-button";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CalendarDays, Check, Clock, Compass, Languages, MapPin, Sparkles, Star, UserRound, Users, X } from "lucide-react";
import { Gallery } from "@/components/site/gallery";
import { BookTourCard } from "@/components/site/book-tour-card";
import { Itinerary } from "@/components/site/itinerary";
import { ShareButtons } from "@/components/site/share-buttons";
import { ReviewForm } from "@/components/site/review-form";
import { PackageCard } from "@/components/site/package-card";
import { DirectoryMap } from "@/components/site/map";
import { createClient } from "@/lib/supabase/server";
import type { Departure, Extra, Faq, ItineraryDay, PackageResult, Suit } from "@/lib/types";
import { cn, durationLabel, formatDate, formatKes, formatRange, seatsLabel, siteUrl } from "@/lib/utils";

const getPackage = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("packages")
    .select("*, company:companies!inner(id, name, slug, status, is_sample, licence_verified, whatsapp, phone, logo_url, tagline, location:locations(name)), departures(id, start_date, end_date, seats_total, seats_left, price)")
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
    description: (p.summary || p.description || "").slice(0, 155),
    alternates: { canonical: `/packages/${p.slug}` },
    openGraph: { images: p.cover_url ? [p.cover_url] : undefined },
    robots: p.is_sample ? { index: false } : undefined,
  };
}

const sections = [
  ["overview", "Overview"],
  ["included", "Included"],
  ["itinerary", "Itinerary"],
  ["dates", "Dates"],
  ["map", "Map"],
  ["faq", "FAQ"],
  ["reviews", "Reviews"],
];

export default async function PackagePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ dep?: string }> }) {
  const p = await getPackage((await params).slug);
  if (!p) notFound();
  const { dep } = await searchParams;
  const supabase = await createClient();
  const [{ data: rating }, { data: reviews }, { data: coords }, { data: related }] = await Promise.all([
    supabase.rpc("package_rating", { pid: p.id }),
    supabase.from("reviews").select("id, name, rating, title, body, created_at").eq("package_id", p.id).eq("status", "approved").order("created_at", { ascending: false }).limit(20),
    p.location_id ? supabase.rpc("location_coords", { lid: p.location_id }) : Promise.resolve({ data: [] }),
    supabase.rpc("search_packages", { style: p.travel_style ?? null, lim: 5 }),
  ]);
  const departures = (p.departures ?? []) as Departure[];
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = departures.filter((d) => d.end_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const suits = (p.suits ?? []) as Suit[];
  const itinerary = (p.itinerary ?? []) as ItineraryDay[];
  const faqs = (p.faqs ?? []) as Faq[];
  const extras = (p.extras ?? []) as Extra[];
  const avg = rating?.[0]?.average ? Number(rating[0].average) : null;
  const reviewCount = Number(rating?.[0]?.reviews ?? 0);
  const point = (coords as { lat: number; lng: number }[] | null)?.[0];
  let others = ((related ?? []) as PackageResult[]).filter((x) => x.id !== p.id);
  if (others.length < 4) {
    const { data: more } = await supabase.rpc("search_packages", { lim: 6 });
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
    name: p.title,
    description: p.summary ?? p.description,
    url,
    image: [p.cover_url, ...(p.gallery ?? [])].filter(Boolean),
    touristType: p.travel_style ?? undefined,
    itinerary: itinerary.length ? { "@type": "ItemList", itemListElement: itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title, description: d.text })) } : undefined,
    offers: p.price_from != null ? { "@type": "Offer", price: p.price_from, priceCurrency: p.currency, availability: upcoming.some((d) => d.seats_left > 0) ? "https://schema.org/InStock" : "https://schema.org/PreOrder", url } : undefined,
    aggregateRating: avg && reviewCount ? { "@type": "AggregateRating", ratingValue: avg, reviewCount } : undefined,
    provider: { "@type": "TravelAgency", name: p.company.name, url: `${siteUrl()}/companies/${p.company.slug}` },
  };

  return (
    <div className="bg-cream">
      {!p.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}

      <Track view="package_view" package={p.id} />
      <div className="wrap pt-6">
        <nav className="mb-4 text-xs text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:underline">Home</Link> / <Link href="/packages" className="hover:underline">Tours</Link>
          {p.destination && <> / <span>{p.destination}</span></>}
        </nav>
        <Gallery images={[p.cover_url ?? "", ...(p.gallery ?? [])]} title={p.title} videoUrl={p.video_url} />
      </div>

      <div className="wrap pt-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {p.featured && <span className="rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold text-white">Featured</span>}
              {p.is_sample && <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-[#a51b21]">Sample offer</span>}
              {avg ? (
                <a href="#reviews" className="flex items-center gap-1 text-sm font-bold"><Star className="size-4 fill-[#f4b400] text-[#f4b400]" /> {avg.toFixed(2)} <span className="font-normal text-muted">({reviewCount} {reviewCount === 1 ? "review" : "reviews"})</span></a>
              ) : (
                <a href="#reviews" className="text-sm text-muted hover:underline">No reviews yet</a>
              )}
            </div>
            <h1 className="max-w-[900px] text-[clamp(30px,4.2vw,52px)] font-extrabold">{p.title}</h1>
            <p className="mt-1.5 text-sm text-muted">By <Link href={`/companies/${p.company.slug}`} className="font-bold text-ink underline">{p.company.name}</Link></p>
          </div>
          <div className="flex items-center gap-2"><FavouriteButton kind="package" id={p.id} label /><ShareButtons url={url} title={p.title} /></div>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-white p-5 sm:grid-cols-3 lg:grid-cols-7">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 lg:border-r lg:border-line lg:pr-3">
            <dt className="text-[11px] font-bold uppercase tracking-wider text-muted">From</dt>
            <dd className="text-2xl font-extrabold tracking-[-0.03em] text-brand">{formatKes(p.price_from, p.currency)}</dd>
          </div>
          {meta.map(([Icon, label, value]) => (
            <div key={label} className="flex items-start gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e6ebdf] text-brand"><Icon className="size-4" /></span>
              <div className="min-w-0">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</dt>
                <dd className="text-sm font-bold">{value ?? "—"}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      <div className="sticky top-[68px] z-30 mt-6 border-y border-line bg-cream/95 backdrop-blur lg:top-[76px]">
        <nav className="wrap flex gap-1 overflow-auto py-2.5" aria-label="Sections">
          {sections.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-[#3d5748] hover:bg-[#1f3a2c] hover:text-white">{label}</a>
          ))}
          <a href="#book" className="ml-auto whitespace-nowrap rounded-full bg-brand px-4 py-1.5 text-[13px] font-bold text-white lg:hidden">Book</a>
        </nav>
      </div>

      <div className="wrap grid gap-8 py-10 lg:grid-cols-[1fr_370px]">
        <div className="min-w-0 space-y-14">
          <section id="overview" className="scroll-mt-40">
            <SectionTitle kicker="About this tour" title="Overview" />
            {p.description && <p className="max-w-[760px] whitespace-pre-line text-[#46564d]">{p.description}</p>}
            {p.highlights.length > 0 && (
              <>
                <h3 className="mb-3 mt-7 text-lg font-extrabold">Highlights</h3>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {p.highlights.map((h: string) => (
                    <li key={h} className="flex gap-3 rounded-xl bg-white p-4 text-sm font-semibold"><Sparkles className="mt-0.5 size-4 shrink-0 text-accent" /> {h}</li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section id="included" className="scroll-mt-40">
            <SectionTitle kicker="Inclusions" title="What’s included" />
            <div className="rounded-2xl bg-white p-6 md:p-7">
              <ul className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
                {p.inclusions.map((x: string) => (
                  <li key={x} className="flex gap-3 text-sm font-semibold"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e6ebdf] text-brand"><Check className="size-3.5" /></span> {x}</li>
                ))}
              </ul>
              {p.exclusions.length > 0 && (
                <>
                  <h3 className="mb-3.5 mt-7 border-t border-dashed border-line pt-6 text-xs font-extrabold uppercase tracking-[0.12em] text-[#4f6554]">Not included</h3>
                  <ul className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
                    {p.exclusions.map((x: string) => (
                      <li key={x} className="flex gap-3 text-sm font-semibold"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#fbeff0] text-accent"><X className="size-3.5" /></span> {x}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            {suits.length > 0 && (
              <div className="mt-4 rounded-2xl bg-[#1f3a2c] p-6 text-white md:p-7">
                <h3 className="mb-4 text-xl font-extrabold">Who this trip is perfect for</h3>
                <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {suits.map((s) => (
                    <li key={s.title} className="flex gap-3">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                      <span><strong className="block text-sm">{s.title}</strong>{s.text && <span className="text-sm text-[#c9d8cd]">{s.text}</span>}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {itinerary.length > 0 && (
            <section id="itinerary" className="scroll-mt-40">
              <SectionTitle kicker="Day by day" title="Tour plan" />
              <Itinerary days={itinerary} />
            </section>
          )}

          <section id="dates" className="scroll-mt-40">
            <SectionTitle kicker="Availability" title="Dates and prices" />
            {upcoming.length ? (
              <div className="overflow-hidden rounded-2xl bg-white">
                <table className="w-full text-sm">
                  <thead className="bg-[#f6f7f2] text-left text-xs uppercase tracking-wider text-muted"><tr><th className="p-4">Departure</th><th className="hidden p-4 sm:table-cell">Availability</th><th className="p-4">Price</th><th className="p-4" /></tr></thead>
                  <tbody>
                    {upcoming.slice(0, 12).map((d) => {
                      const sold = d.seats_left <= 0;
                      return (
                        <tr key={d.id} className={cn("border-t border-line", sold && "text-[#9aa39d]")}>
                          <td className="p-4"><span className="flex items-center gap-2 font-bold"><CalendarDays className="size-4 shrink-0 text-brand" /> {formatRange(d.start_date, d.end_date)}</span></td>
                          <td className={cn("hidden p-4 sm:table-cell", !sold && d.seats_left <= 3 && "font-bold text-[#c2621a]")}>{seatsLabel(d.seats_left)}</td>
                          <td className="p-4 font-bold">{formatKes(d.price ?? p.price_from, p.currency)}</td>
                          <td className="p-4 text-right">
                            {sold ? <span className="text-xs">Sold out</span> : <Link href={`?dep=${d.id}#book`} scroll={false} className={cn("whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold", dep === d.id ? "bg-brand text-white" : "border border-brand text-brand hover:bg-brand-mint")}>{dep === d.id ? "Selected" : "Select"}</Link>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-2xl bg-white p-6 text-sm text-muted">This tour runs on request. Choose your preferred date in the booking box and the company will confirm.</p>
            )}
          </section>

          {point && (
            <section id="map" className="scroll-mt-40">
              <SectionTitle kicker="Where you’ll go" title="Tour map" />
              <div className="overflow-hidden rounded-2xl bg-white p-2">
                <DirectoryMap height={360} points={[{ id: p.id, lat: point.lat, lng: point.lng, title: p.destination ?? p.title, subtitle: p.title }]} />
              </div>
            </section>
          )}

          {(faqs.length > 0 || p.good_to_know.length > 0) && (
            <section id="faq" className="scroll-mt-40">
              <SectionTitle kicker="Before you go" title="Good to know & FAQ" />
              {p.good_to_know.length > 0 && (
                <ul className="mb-4 space-y-2.5 rounded-2xl bg-white p-6">
                  {p.good_to_know.map((g: string) => <li key={g} className="flex gap-3 text-sm"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" /> {g}</li>)}
                </ul>
              )}
              <div className="space-y-2">
                {faqs.map((f, i) => (
                  <details key={f.q} open={i === 0} className="group rounded-xl bg-white px-5 py-4">
                    <summary className="flex cursor-pointer list-none justify-between gap-4 font-bold after:text-xl after:leading-none after:text-[#65836c] after:content-['+'] group-open:after:content-['−']">{f.q}</summary>
                    <p className="mt-2 text-sm text-[#46564d]">{f.a}</p>
                  </details>
                ))}
              </div>
              <p className="mt-4 text-xs text-muted">Check the company’s tourism licence with the <a className="font-bold text-brand underline" href="https://www.tra.go.ke/" target="_blank" rel="noopener">Tourism Regulatory Authority</a> before paying.</p>
            </section>
          )}

          <section id="reviews" className="scroll-mt-40">
            <SectionTitle kicker="Traveller reviews" title="Reviews" />
            <div className="mb-5 flex flex-wrap items-center gap-5 rounded-2xl bg-white p-6">
              <div className="text-center">
                <p className="text-5xl font-extrabold">{avg ? avg.toFixed(1) : "—"}</p>
                <p className="text-xs text-muted">out of 5</p>
              </div>
              <div>
                <div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("size-5", avg && avg >= n - 0.25 ? "fill-[#f4b400] text-[#f4b400]" : "text-[#cfd6cf]")} />)}</div>
                <p className="mt-1 text-sm text-muted">{reviewCount ? `${reviewCount} ${reviewCount === 1 ? "review" : "reviews"}` : "No reviews yet."}</p>
              </div>
            </div>
            {reviews && reviews.length > 0 && (
              <ul className="mb-6 space-y-3">
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{r.name}</strong>
                      <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("size-4", r.rating >= n ? "fill-[#f4b400] text-[#f4b400]" : "text-[#cfd6cf]")} />)}</span>
                    </div>
                    <p className="text-xs text-muted">{formatDate(r.created_at.slice(0, 10))}</p>
                    {r.title && <p className="mt-2 font-bold">{r.title}</p>}
                    <p className="mt-1 whitespace-pre-line text-sm text-[#46564d]">{r.body}</p>
                  </li>
                ))}
              </ul>
            )}
            {p.is_sample ? <p className="text-sm text-muted">Reviews are switched off on sample offers.</p> : <ReviewForm packageId={p.id} />}
          </section>

          <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-5">
            <span className="grid size-14 place-items-center rounded-xl bg-brand-mint text-xl font-extrabold text-brand">{p.company.name.slice(0, 1)}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Your tour operator</p>
              <p className="font-extrabold">{p.company.name}</p>
              {p.company.tagline && <p className="text-sm text-muted">{p.company.tagline}</p>}
            </div>
            <Link href={`/companies/${p.company.slug}`} className="rounded-full border border-brand px-4 py-2 text-sm font-bold text-brand hover:bg-brand-mint">View profile</Link>
          </section>
        </div>

        <aside>
          <div className="lg:sticky lg:top-36 lg:max-h-[calc(100dvh-10rem)] [scrollbar-width:thin] lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:pb-2 lg:-mx-1">
            <BookTourCard
              packageId={p.id} title={p.title} url={url} companyId={p.company.id} companyName={p.company.name} isSample={p.is_sample}
              whatsapp={p.company.whatsapp ?? p.company.phone} currency={p.currency} adultPrice={p.price_from} youthPrice={p.youth_price} childPrice={p.child_price}
              minAge={p.min_age} groupSizeMax={p.group_size_max} extras={extras} departures={departures} initialDeparture={dep}
            />
            <Link href={`/companies/${p.company.slug}#enquire`} className="mt-3 block text-center text-sm font-bold text-brand hover:underline">Have a question? Ask {p.company.name.split(" —")[0]}</Link>
          </div>
        </aside>
      </div>

      {others.length > 0 && (
        <section className="border-t border-line bg-white py-12">
          <div className="wrap">
            <SectionTitle kicker="You may also like" title="Explore other options" />
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">{others.map((o) => <PackageCard key={o.id} p={o} />)}</div>
          </div>
        </section>
      )}
    </div>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-5">
      <span className="flex items-center gap-2.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#3d5748] before:h-0.5 before:w-6 before:bg-accent before:content-['']">{kicker}</span>
      <h2 className="mt-2 text-[clamp(26px,3vw,36px)] font-extrabold">{title}</h2>
    </div>
  );
}
