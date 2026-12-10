import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowRight, CalendarDays, Check, Clock, MapPin, Sparkles, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookingWidget } from "@/components/site/booking-widget";
import { createClient } from "@/lib/supabase/server";
import type { Departure, ItineraryDay, Suit } from "@/lib/types";
import { durationLabel, formatKes, formatRange, siteUrl } from "@/lib/utils";

const getPackage = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("packages")
    .select("*, company:companies!inner(id, name, slug, status, is_sample, licence_verified, location:locations(name)), departures(id, start_date, end_date, seats_total, seats_left, price)")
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

const tabs = [
  ["highlights", "Highlights"],
  ["itinerary", "Itinerary"],
  ["included", "What’s included"],
  ["dates", "Dates"],
  ["good-to-know", "Good to know"],
];

export default async function PackagePage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getPackage((await params).slug);
  if (!p) notFound();
  const departures = (p.departures ?? []) as Departure[];
  const today = new Date().toISOString().slice(0, 10);
  const next = departures.filter((d) => d.start_date >= today && d.seats_left > 0).sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
  const suits = (p.suits ?? []) as Suit[];
  const itinerary = (p.itinerary ?? []) as ItineraryDay[];
  const subtitle = [p.destination, durationLabel(p.duration_days, p.duration_nights)].filter(Boolean).join(" · ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: p.title,
    description: p.summary ?? p.description,
    url: `${siteUrl()}/packages/${p.slug}`,
    image: p.cover_url ?? undefined,
    touristType: p.travel_style ?? undefined,
    itinerary: itinerary.length ? { "@type": "ItemList", itemListElement: itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title, description: d.text })) } : undefined,
    offers: p.price_from != null ? { "@type": "Offer", price: p.price_from, priceCurrency: p.currency, availability: next ? "https://schema.org/InStock" : "https://schema.org/PreOrder" } : undefined,
    provider: { "@type": "TravelAgency", name: p.company.name, url: `${siteUrl()}/companies/${p.company.slug}` },
  };

  return (
    <div className="bg-cream">
      {!p.is_sample && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <section className="relative isolate flex min-h-[340px] items-end overflow-hidden bg-brand-deep text-white md:min-h-[420px]">
        {p.cover_url && <Image src={p.cover_url} alt={p.title} fill priority sizes="100vw" className="-z-10 object-cover" />}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#0b2a1ce6_5%,#0b2a1c40_65%,transparent)]" />
        <div className="wrap pb-9 pt-24">
          <nav className="mb-3 text-xs text-[#e0f1e5]" aria-label="Breadcrumb">
            <Link href="/packages" className="hover:underline">Travel packages</Link>
            {p.destination && <> / <span>{p.destination}</span></>}
          </nav>
          <div className="mb-2 flex flex-wrap gap-2">
            {p.travel_style && <Badge className="bg-white/15 text-white">{p.travel_style}</Badge>}
            {p.is_sample && <Badge variant="sample" className="bg-white">Sample offer</Badge>}
          </div>
          <h1 className="max-w-[860px] text-[clamp(32px,4.8vw,60px)] font-extrabold">{p.title}</h1>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#e0e8df]">
            <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {p.destination ?? "Kenya"}</span>
            <span className="flex items-center gap-1.5"><Clock className="size-4" /> {durationLabel(p.duration_days, p.duration_nights)}</span>
            <span>Offered by <Link href={`/companies/${p.company.slug}`} className="font-bold underline">{p.company.name}</Link></span>
          </p>
        </div>
      </section>

      <div className="sticky top-[68px] z-30 border-b border-line bg-cream/95 backdrop-blur lg:top-[76px]">
        <nav className="wrap flex gap-1 overflow-auto py-2.5" aria-label="Sections">
          {tabs.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-[#3d5748] hover:bg-[#1f3a2c] hover:text-white">
              {label}
            </a>
          ))}
        </nav>
      </div>

      <div className="wrap grid gap-8 py-10 lg:grid-cols-[1fr_330px]">
        <div className="min-w-0 space-y-14">
          <section id="highlights" className="scroll-mt-40">
            <SectionTitle kicker="Overview" title="Trip highlights" />
            {p.description && <p className="mb-5 max-w-[720px] whitespace-pre-line text-[#46564d]">{p.description}</p>}
            <ul className="grid gap-3 sm:grid-cols-2">
              {p.highlights.map((h: string) => (
                <li key={h} className="flex gap-3 rounded-xl bg-white p-4 text-sm font-semibold">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" /> {h}
                </li>
              ))}
            </ul>
          </section>

          {itinerary.length > 0 && (
            <section id="itinerary" className="scroll-mt-40">
              <SectionTitle kicker="Day by day" title="Itinerary" />
              <ol className="space-y-3">
                {itinerary.map((d, i) => (
                  <li key={d.day}>
                    <details open={i === 0} className="group rounded-xl bg-white p-5">
                      <summary className="flex cursor-pointer list-none items-center gap-4 font-extrabold">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-mint text-sm text-brand">D{d.day}</span>
                        <span className="flex-1">{d.title}</span>
                        <span className="text-xl font-normal text-[#65836c] group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-3 pl-14 text-sm text-[#46564d]">{d.text}</p>
                    </details>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section id="included" className="scroll-mt-40">
            <SectionTitle kicker="Inclusions" title="What’s included" />
            <div className="rounded-2xl bg-white p-6 md:p-7">
              <ul className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
                {p.inclusions.map((x: string) => (
                  <li key={x} className="flex gap-3 text-sm font-semibold">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e6ebdf] text-brand"><Check className="size-3.5" /></span> {x}
                  </li>
                ))}
              </ul>
              {p.exclusions.length > 0 && (
                <>
                  <h3 className="mb-3.5 mt-7 border-t border-dashed border-line pt-6 text-xs font-extrabold uppercase tracking-[0.12em] text-[#4f6554]">Not included</h3>
                  <ul className="grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
                    {p.exclusions.map((x: string) => (
                      <li key={x} className="flex gap-3 text-sm font-semibold">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#eef0ea] text-[#8a958e]"><X className="size-3.5" /></span> {x}
                      </li>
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
                      <span>
                        <strong className="block text-sm">{s.title}</strong>
                        {s.text && <span className="text-sm text-[#c9d8cd]">{s.text}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section id="dates" className="scroll-mt-40">
            <SectionTitle kicker="Availability" title="Dates and prices" />
            <BookingWidget
              departures={departures}
              priceFrom={p.price_from}
              currency={p.currency}
              companyId={p.company.id}
              companyName={p.company.name}
              packageId={p.id}
              isSample={p.is_sample}
              title={p.title}
              subtitle={subtitle}
              groupSizeMax={p.group_size_max}
            />
          </section>

          {p.good_to_know.length > 0 && (
            <section id="good-to-know" className="scroll-mt-40">
              <SectionTitle kicker="Before you go" title="Good to know" />
              <ul className="space-y-2.5 rounded-2xl bg-white p-6">
                {p.good_to_know.map((g: string) => (
                  <li key={g} className="flex gap-3 text-sm"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" /> {g}</li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted">Check the company’s tourism licence with the <a className="font-bold text-brand underline" href="https://www.tra.go.ke/" target="_blank" rel="noopener">Tourism Regulatory Authority</a> before paying.</p>
            </section>
          )}
        </div>

        <aside className="order-first lg:order-none">
          <div className="rounded-2xl bg-white p-6 shadow-[0_10px_35px_#095a2d14] lg:sticky lg:top-36">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">From</p>
            <p className="text-[34px] font-extrabold leading-none tracking-[-0.04em]">
              {formatKes(p.price_from, p.currency)} <span className="text-sm font-semibold tracking-normal text-muted">per person</span>
            </p>
            <ul className="my-5 space-y-3 border-t border-dashed border-line pt-5 text-sm font-semibold">
              <li className="flex items-center gap-3"><Icon><Clock className="size-3.5" /></Icon>{durationLabel(p.duration_days, p.duration_nights)}</li>
              <li className="flex items-center gap-3"><Icon><MapPin className="size-3.5" /></Icon>{p.destination ?? "Kenya"}</li>
              {next && <li className="flex items-center gap-3"><Icon><CalendarDays className="size-3.5" /></Icon>Next: {formatRange(next.start_date, next.end_date)}</li>}
              {p.group_size_max && <li className="flex items-center gap-3"><Icon><Users className="size-3.5" /></Icon>Up to {p.group_size_max} travellers</li>}
            </ul>
            <Button asChild className="h-12 w-full rounded-full">
              <a href="#dates">Check dates <ArrowRight /></a>
            </Button>
            <Button asChild variant="outline" className="mt-2.5 h-12 w-full rounded-full text-ink">
              <Link href={`/companies/${p.company.slug}#enquire`}>Ask {p.company.name.split(" —")[0]} a question</Link>
            </Button>
            <p className="mt-4 text-center text-xs text-muted">
              Offered by <Link href={`/companies/${p.company.slug}`} className="font-bold text-ink underline">{p.company.name}</Link>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-5">
      <span className="flex items-center gap-2.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#3d5748] before:h-0.5 before:w-6 before:bg-[#a0522d] before:content-['']">{kicker}</span>
      <h2 className="mt-2 text-[clamp(28px,3vw,38px)] font-extrabold">{title}</h2>
    </div>
  );
}

function Icon({ children }: { children: React.ReactNode }) {
  return <span className="grid size-7 place-items-center rounded-full bg-[#e6ebdf] text-brand">{children}</span>;
}
