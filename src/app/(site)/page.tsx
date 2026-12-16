import { BadgeFeatured } from "@/components/site/badge-featured";
import { withCovers } from "@/lib/cover";
import { Suspense } from "react";
import Link from "next/link";
import { preload } from "react-dom";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import {
  ArrowRight,
  BadgeCheck,
  Globe,
  MapPin,
  MessageSquare,
  Palmtree,
  Plane,
  ShieldCheck,
  Sparkles,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { FeaturedListings } from "@/components/site/featured-listings";
import { SponsoredTop } from "@/components/site/sponsored-top";
import { HeroSearch } from "@/components/site/home/hero-search";
import { DestinationCarousel } from "@/components/site/home/destination-carousel";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { categoryHref, durationLabel, formatKes } from "@/lib/utils";
import { CompanyCard } from "@/components/site/company-card";
import { PackageCard } from "@/components/site/package-card";
import { RecentlyViewed } from "@/components/site/recently-viewed";
import { CategoryIcon } from "@/components/site/icons";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import {
  getCategories,
  getCountyStats,
  getLocations,
  HOTEL_SELECT,
  VEHICLE_SELECT,
} from "@/lib/queries";
import type { CompanyResult, Hotel, PackageResult, Vehicle } from "@/lib/types";
import { HotelCard } from "@/components/site/hotel-card";
import { VehicleCard } from "@/components/site/vehicle-card";
import { ExperienceTabs } from "@/components/site/experience-tabs";
import { InitialsCover } from "@/components/site/initials-cover";
import type { Metadata } from "next";
import { canonicalAlt as homeCanonical } from "@/lib/utils";

export const metadata: Metadata = { alternates: homeCanonical("/") };
import { getBadges } from "@/lib/badges";

export const revalidate = 120;

const HERO_SRCSET = "/hero/hero-safari-640.webp 640w, /hero/hero-safari-1024.webp 1024w, /hero/hero-safari-1440.webp 1440w, /hero/hero-safari-2000.webp 2000w";
const HERO_SRCSET_AVIF = HERO_SRCSET.replace(/\.webp/g, ".avif");
const HERO_BLUR = "data:image/webp;base64,UklGRtYAAABXRUJQVlA4IMoAAADQBACdASoYAA4APtFUo0uoJKMhsAgBABoJbACdMoGvji13Fz6u832UXeN3sFEq4AD969dt9rIvZ4Kif+7+muUY1ikZ0w9o5khHC/zBA9yg3oGUxsnOef+wo5vaAvqa52Kz9UL1dCdJDXnpoFNhpqkpAqDlOQPbAIae/utpJ4VGDiRKwmOqdsXDNYKxndkqYUoT0HQCMxWLOwYkv/nPdXxZIgGB0d0G/SMeQ8jv6OAyvQ7E7W0Y2U7u41sjVjb8eUfkcxUOuExtwAAA";

// Owner-supplied marketing claim shown in the hero; edit here to change it.
const TRUST_LINE = "Trusted by 250,000+ happy travellers";

const faqs = [
  [
    "How do I check whether a tour company is licensed?",
    "Ask the provider for its current tourism licence and confirm its details through the Tourism Regulatory Authority. A directory listing alone is not proof of licensing.",
  ],
  [
    "What is the difference between a tour operator and a travel agency?",
    "A tour operator typically creates and runs travel itineraries, while a travel agency helps arrange or sell travel services, including accommodation and flights. Some businesses offer both.",
  ],
  [
    "What should I compare before booking a safari?",
    "Compare the itinerary, accommodation, transport, park fees, meals, cancellation terms and the total quoted price. Ask which items are excluded.",
  ],
  [
    "Can I request a customised itinerary?",
    "Many operators offer tailor-made trips. Share your preferred destination, duration, group size and interests to help them prepare a suitable proposal.",
  ],
];

export default function HomePage() {
  // Start downloading the hero photo as early as possible (sent as a <link rel="preload"> in the page head).
  preload("/hero/hero-safari-1440.avif", { as: "image", imageSrcSet: HERO_SRCSET_AVIF, imageSizes: "100vw", fetchPriority: "high", type: "image/avif" });

  return (
    <>
      <section
        aria-labelledby="hero-title"
        className="relative isolate overflow-hidden bg-[#f4f7f2]"
      >
        {/* Pre-sized AVIF and WebP copies in /public/hero are served as-is (no on-the-fly resizing) with top priority; the
            tiny blurred preview behind it shows instantly while the real photo arrives. */}
        <picture>
        {/* AVIF copies are about 40% smaller; browsers without AVIF use the WebP ones */}
        <source type="image/avif" srcSet={HERO_SRCSET_AVIF} sizes="100vw" />
        <img
          src="/hero/hero-safari-1440.webp"
          srcSet={HERO_SRCSET}
          sizes="100vw"
          alt="Two travellers on a rock watching elephants, zebras and hot-air balloons over the savanna"
          fetchPriority="high"
          decoding="async"
          width={2000}
          height={1126}
          style={{ backgroundImage: `url(${HERO_BLUR})`, backgroundSize: "cover" }}
          className="absolute inset-0 -z-10 size-full object-cover object-[45%_center] md:origin-[0%_50%] md:scale-[1.12] md:object-[0%_50%]"
        />
        </picture>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#f4f7f2f2_0%,#f4f7f2d9_58%,#f4f7f2_100%)] md:bg-[linear-gradient(90deg,#f4f7f2ed_0%,#f4f7f2d1_22%,#f4f7f259_34%,#f4f7f200_42%)]" />
        <div className="wrap relative grid items-center pb-28 pt-6 md:pb-28 md:pt-7">
          <div className="md:max-w-[46%] lg:max-w-[470px]">
            <svg
              aria-hidden
              viewBox="0 0 120 40"
              className="mb-1 h-6 w-20 text-brand/60"
            >
              <path
                d="M2 34c20-4 34-18 58-20s38 10 56-10"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="4 5"
                strokeLinecap="round"
              />
              <path d="M108 2l10 3-8 7z" fill="currentColor" />
            </svg>
            <h1
              id="hero-title"
              className="text-[clamp(32px,3.5vw,52px)] font-bold leading-[1.12] tracking-[-0.02em] text-brand"
            >
              Explore Kenya,
              <br />
              Create{" "}
              <span className="relative inline-block font-extrabold italic text-accent">
                Memories
                <svg
                  aria-hidden
                  viewBox="0 0 300 20"
                  className="absolute -bottom-2 left-0 h-3 w-full text-accent/70"
                >
                  <path
                    d="M3 15C80 4 210 2 297 9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="mt-4 max-w-[520px] text-[16px] font-medium leading-[1.7] text-[#2f4237] md:text-[16px]">
              Find safari operators, travel agencies, hotels and car hire across
              all 47 counties. Compare options and enquire directly, with no
              booking fees.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <Link
                href="/counties"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white shadow-[0_10px_24px_-10px_#0d9482] transition hover:bg-[#0b7b6c]"
              >
                Explore destinations <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/packages"
                className="inline-flex h-11 items-center rounded-xl bg-white px-6 text-sm font-bold text-ink shadow-[0_6px_18px_-10px_#0b2a1c66] ring-1 ring-[#e3e7e1] transition hover:ring-brand"
              >
                View packages
              </Link>
            </div>
            <div className="mt-5 flex items-center gap-3 text-sm text-[#41564a]">
              <span className="flex -space-x-2.5">
                {["t1", "t2", "t3", "t4"].map((a) => (
                  <Image
                    key={a}
                    src={`/avatars/${a}.webp`}
                    alt="Traveller"
                    width={42}
                    height={42}
                    unoptimized
                    priority
                    className="size-[42px] rounded-full object-cover ring-[3px] ring-white"
                  />
                ))}
              </span>
              <span className="font-semibold text-ink">{TRUST_LINE}</span>
            </div>
          </div>
        </div>
        <div className="absolute bottom-[130px] right-4 z-[6] hidden w-[200px] rotate-3 rounded-2xl bg-white p-4 text-center shadow-[0_22px_44px_-14px_#0b2a1c80] lg:block xl:right-10">
          <span className="flex items-center justify-center gap-1 text-xs font-bold text-accent">
            <Sparkles className="size-3.5" /> Free for travellers
          </span>
          <strong className="mt-1 block text-[23px] font-bold leading-tight text-brand">
            No booking fees
          </strong>
          <span className="text-sm text-muted">
            Enquire straight with the operator
          </span>
        </div>
      </section>

      <div className="wrap relative z-[5] -mt-20">
        <Suspense fallback={<div className="h-40 rounded-3xl bg-white shadow" role="status" aria-label="Loading search" />}>
          <HomeSearch />
        </Suspense>
      </div>

      <section className="pb-4 pt-10 md:pt-12" aria-label="Why use this directory">
        <div className="wrap phone-grid grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            [
              ShieldCheck,
              "Licence information",
              "Check before you book",
              "bg-[#e3f4f1] text-brand",
            ],
            [
              MessageSquare,
              "Direct enquiries",
              "Talk to the operator",
              "bg-[#fdeee6] text-accent",
            ],
            [
              BadgeCheck,
              "No booking fees",
              "Free for travellers",
              "bg-[#fff3dc] text-[#b26b00]",
            ],
            [
              Globe,
              "All 47 counties",
              "Coast to the lakes",
              "bg-[#e7f0fb] text-[#2f6fd6]",
            ],
          ].map(([Icon, t, d, tone]) => {
            const I = Icon as typeof ShieldCheck;
            return (
              <div
                key={t as string}
                className="flex flex-col items-start gap-2.5 rounded-2xl bg-white p-3.5 ring-1 ring-[#e9ece6] sm:flex-row sm:items-center sm:gap-3 sm:p-4"
              >
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone as string}`}
                >
                  <I className="size-5" />
                </span>
                <span>
                  <strong className="block text-sm">{t as string}</strong>
                  <small className="text-xs text-muted">{d as string}</small>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <Suspense fallback={<div className="wrap min-h-96 py-10" role="status">Loading the directory…</div>}>
        <DirectorySections />
      </Suspense>
    </>
  );
}

async function HomeSearch() {
  const [categories, counties] = await Promise.all([getCategories(), getCountyStats()]);
  return (
    <HeroSearch
      counties={[...counties]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => ({ slug: c.slug, name: c.name }))}
      categories={categories}
    />
  );
}

// Start badge lookup when companies arrive, even if other listings are still loading.
async function loadCompanies() {
  const { data } = await createClient().rpc("search_companies", { lim: 6 });
  const companies = (data ?? []) as CompanyResult[];
  const badges = await getBadges(companies.map((company) => company.id));
  return [companies, badges] as const;
}

async function DirectorySections() {
  const supabase = await createClient();
  const [
    categories,
    locations,
    [companies, badges],
    packagesRes,
    counties,
    hotelsRes,
    vehiclesRes,
    dealsRes,
    postsRes,
  ] = await Promise.all([
    getCategories(),
    getLocations(),
    loadCompanies(),
    supabase.rpc("search_packages_v2", { lim: 6 }),
    getCountyStats(),
    supabase
      .from("hotels")
      .select(HOTEL_SELECT)
      .eq("status", "published")
      .eq("company.status", "approved")
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(6),
    supabase
      .from("vehicles")
      .select(VEHICLE_SELECT)
      .eq("status", "published")
      .eq("company.status", "approved")
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(6),
    supabase.rpc("search_packages_v2", { only_featured: true, lim: 3 }),
    supabase
      .from("posts")
      .select("slug, title, excerpt, cover_url, category")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(3),
  ]);
  const posts = (postsRes.data ?? []) as { slug: string; title: string; excerpt: string | null; cover_url: string | null; category: string | null }[];
  const deals = withCovers(dealsRes.data as PackageResult[] | null).length
    ? withCovers(dealsRes.data as PackageResult[] | null)
    : withCovers(packagesRes.data as PackageResult[] | null).slice(0, 3);
  const popular = [...counties]
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        b.tours - a.tours ||
        Number(!!b.image_url) - Number(!!a.image_url),
    )
    .slice(0, 10);
  const hotels = (hotelsRes.data ?? []) as unknown as Hotel[];
  const vehicles = (vehiclesRes.data ?? []) as unknown as Vehicle[];
  const packages = withCovers(packagesRes.data as PackageResult[] | null);
  const iconFor = (slug: string | null) =>
    categories.find((c) => c.slug === slug)?.icon;
  const hasSamples =
    companies.some((c) => c.is_sample) || packages.some((p) => p.is_sample);

  return (
    <>
      <section className="section-space" id="categories">
        <div className="wrap">
          <SectionHeading
            eyebrow="Start here"
            title="What are you looking for?"
            text="Whatever your journey looks like, start with the right travel specialist."
            link={{ href: "/companies", label: "Browse all companies" }}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={categoryHref(c.slug)}
                className="flex min-h-[112px] flex-col items-start rounded-xl border border-line bg-white px-3.5 py-4 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-soft sm:px-4 sm:py-5 md:min-h-[150px]"
              >
                <span className="mb-3 grid size-10 place-items-center rounded-[11px] bg-[#e3f4f1] text-brand sm:mb-3.5 sm:size-[43px]">
                  <CategoryIcon name={c.icon} className="size-6" />
                </span>
                <strong className="text-sm">{c.name}</strong>
                <small className="mt-1 text-xs text-muted">
                  {c.description}
                </small>
                <span className="mt-auto self-end text-lg text-[#7d917f]">
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white section-space" id="featured">
        <div className="wrap space-y-10">
          <FeaturedListings />
          <BadgeFeatured />
          <SponsoredTop scope="overall" where="tour companies in Kenya" />
        </div>
      </section>

      <RecentlyViewed className="wrap pt-8" />
      <section className="section-space" id="destinations">
        <div className="wrap">
          <SectionHeading
            eyebrow="Where to go"
            title="Popular destinations"
            text="Counties travellers ask about most, with the companies, stays and tours in each."
            link={{ href: "/counties", label: "View all 47 counties" }}
          />
          <DestinationCarousel counties={popular} />
        </div>
      </section>

      <section className="pb-8 md:pb-12 lg:pb-16" id="deals">
        <div className="wrap grid gap-4 lg:grid-cols-[1.15fr_2fr]">
          <Link
            href="/packages"
            className="group relative isolate flex min-h-[250px] flex-col overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#0b7b6c,#0d9482_55%,#14b8a0)] p-7 text-white"
          >
            <Plane className="absolute right-8 top-8 -z-10 size-24 -rotate-12 text-white/20 transition duration-500 group-hover:translate-x-2" />
            <svg
              aria-hidden
              viewBox="0 0 200 120"
              className="absolute -bottom-6 -right-6 -z-10 w-64 text-white/10"
            >
              <circle cx="120" cy="120" r="110" fill="currentColor" />
              <path
                d="M20 100c40-30 90-40 160-20"
                stroke="#fff"
                strokeOpacity=".25"
                strokeWidth="2"
                strokeDasharray="5 6"
                fill="none"
              />
            </svg>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#b9ece3]">
              Handpicked by our team
            </span>
            <h2 className="mt-2 text-[clamp(30px,3vw,40px)] font-extrabold leading-tight">
              Top tours
              <br />
              this week
            </h2>
            <p className="mt-2 max-w-xs text-sm text-white/85">
              Featured packages from Kenyan operators. Prices are set by each
              company.
            </p>
            <span className="mt-auto inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand">
              See all tours <ArrowRight className="size-4" />
            </span>
          </Link>
          <div className="phone-grid grid gap-4 sm:grid-cols-3">
            {deals.map((p, i) => (
              <Link
                key={p.id}
                href={`/packages/${p.slug}`}
                className="@container/card group flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_8px_26px_-16px_#0b2a1c66] ring-1 ring-[#e9ece6] transition hover:-translate-y-0.5"
              >
                <div className="relative h-[150px] bg-brand-mint compact:h-[104px]">
                  {!p.cover_url ? <InitialsCover name={p.title} size="sm" /> : (
                    <Image
                      src={p.cover_url} unoptimized={isPrebuiltImage(p.cover_url)}
                      alt={p.title}
                      fill
                      sizes="(max-width:639px) 50vw, 25vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  )}
                  <span
                    className={`absolute left-3 top-3 rounded-md px-2 py-0.5 text-xs font-bold text-white ${["bg-brand", "bg-accent", "bg-[#5b45c9]"][i % 3]}`}
                  >
                    {p.is_sample ? "Sample offer" : "Featured"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4 compact:p-3">
                  <strong className="line-clamp-1 compact:line-clamp-2 compact:text-[15px] compact:leading-snug">{p.title}</strong>
                  <span className="text-xs text-muted compact:mt-0.5 compact:line-clamp-1 compact:text-xs">
                    {durationLabel(p.duration_days, p.duration_nights)}
                    {p.destination ? ` · ${p.destination}` : ""}
                  </span>
                  <span className="mt-2 text-lg font-extrabold text-accent compact:text-[16px]">
                    {p.price_from ? (
                      <>
                        <small className="mr-1 text-xs font-semibold text-muted">
                          from
                        </small>
                        {formatKes(p.price_from, p.currency)}
                      </>
                    ) : (
                      <small className="text-sm font-semibold text-muted">
                        Price on request
                      </small>
                    )}
                  </span>
                  <span className="mt-auto pt-2 text-xs font-bold text-brand">
                    View details →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white section-space" id="experiences">
        <div className="wrap">
          <SectionHeading
            eyebrow="Handpicked across Kenya"
            title="Top local experiences"
            text="Featured companies, packages, places to stay and vehicles, chosen by our team."
          />
          <ExperienceTabs
            tabs={[
              {
                id: "companies",
                label: "Featured companies",
                href: "/companies",
                more: "View all companies",
                content: (
                  <div className="phone-grid grid gap-[18px] md:grid-cols-2 xl:grid-cols-3">
                    {companies.map((c) => (
                      <CompanyCard
                        key={c.id}
                        c={c}
                        badges={badges.get(c.id)}
                        icon={iconFor(c.category_slug)}
                      />
                    ))}
                  </div>
                ),
              },
              {
                id: "packages",
                label: "Featured packages",
                href: "/packages",
                more: "View all packages",
                content: (
                  <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {packages.map((p) => (
                      <PackageCard key={p.id} p={p} />
                    ))}
                  </div>
                ),
              },
              {
                id: "hotels",
                label: "Featured hotels",
                href: "/hotels",
                more: "View all hotels & lodges",
                content: hotels.length ? (
                  <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {hotels.map((h) => (
                      <HotelCard key={h.id} h={h} />
                    ))}
                  </div>
                ) : (
                  <Empty text="No hotels listed yet." />
                ),
              },
              {
                id: "cars",
                label: "Featured car hire",
                href: "/car-hire",
                more: "View all car hire",
                content: vehicles.length ? (
                  <div className="phone-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {vehicles.map((v) => (
                      <VehicleCard key={v.id} v={v} />
                    ))}
                  </div>
                ) : (
                  <Empty text="No vehicles listed yet." />
                ),
              },
            ]}
          />
          {hasSamples && (
            <p className="mt-6 text-center text-xs text-[#6d796e]">
              Listings marked “Sample” are fictional examples, not licensed or
              verified businesses.
            </p>
          )}
        </div>
      </section>

      <section className="section-space" id="quote">
        <div className="wrap">
          <div className="relative grid items-center gap-8 overflow-hidden rounded-[20px] bg-brand p-7 text-white md:p-11 lg:grid-cols-[1.2fr_.8fr]">
            <div>
              <span className="eyebrow text-white">
                One trip. More options.
              </span>
              <h2 className="my-3 text-[clamp(30px,3.3vw,46px)] font-extrabold">
                Not sure which company to choose?
              </h2>
              <p className="mb-6 max-w-[540px] text-[#cfe7e2]">
                Browse packages from different companies side by side, then send
                an enquiry straight to the operators that fit your trip.
              </p>
              <Button asChild variant="accent">
                <Link href="/packages">
                  Plan my trip <ArrowRight />
                </Link>
              </Button>
            </div>
            <div className="relative z-[1] rounded-[13px] border border-white/10 bg-white/5 p-5">
              {[
                [
                  "01",
                  "Describe your trip",
                  "Choose a destination and travel style.",
                ],
                [
                  "02",
                  "Find relevant providers",
                  "Match your needs with travel specialists.",
                ],
                [
                  "03",
                  "Compare your options",
                  "Choose an itinerary that suits you.",
                ],
              ].map(([n, t, s], i) => (
                <div
                  key={n}
                  className={`flex items-center gap-3 py-3 ${i ? "border-t border-white/10" : ""}`}
                >
                  <b className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-[14px]">
                    {n}
                  </b>
                  <span>
                    <strong className="block text-sm">{t}</strong>
                    <small className="text-xs text-[#c1d3c4]">{s}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="pb-8 md:pb-12 lg:pb-16" id="towns">
        <div className="wrap">
          <SectionHeading
            eyebrow="Find local expertise"
            title="Browse companies by location"
          />
          <div className="flex flex-wrap gap-2.5">
            {locations
              .filter((l) => l.kind === "town" && (l.sort ?? 99) < 50)
              .map((l) => (
                <Link
                  key={l.slug}
                  href={`/companies?loc=${l.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-[14px] font-semibold text-[#3d5748] hover:bg-brand-mint"
                >
                  <MapPin className="size-4" /> {l.name} →
                </Link>
              ))}
          </div>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="bg-white section-space" id="blog">
          <div className="wrap">
            <SectionHeading
              eyebrow="From the blog"
              title="Travel guides and tips"
              text="Safari advice, destination guides and news from across Kenya."
              link={{ href: "/blog", label: "Read the blog" }}
            />
            <div className="phone-grid grid gap-5 md:grid-cols-3">
              {posts.map((p) => (
                <Link
                  key={p.slug}
                  href={`/blog/${p.slug}`}
                  className="@container/card group overflow-hidden rounded-[20px] bg-paper ring-1 ring-[#e6ebe3] transition hover:-translate-y-0.5 hover:shadow-soft"
                >
                  <div className="relative aspect-[16/9] bg-brand-mint">
                    {p.cover_url ? (
                      <Image src={p.cover_url} unoptimized={isPrebuiltImage(p.cover_url)} alt={p.title} fill sizes="(max-width:639px) 50vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <InitialsCover name={p.title} size="sm" />
                    )}
                  </div>
                  <div className="p-5 compact:p-3">
                    {p.category && <span className="text-xs font-bold uppercase tracking-wider text-accent compact:line-clamp-1">{p.category}</span>}
                    <strong className="mt-1 line-clamp-2 block text-lg leading-snug group-hover:text-brand compact:line-clamp-3 compact:text-[15px]">{p.title}</strong>
                    {p.excerpt && <p className="mt-2 line-clamp-2 text-sm text-muted compact:hidden">{p.excerpt}</p>}
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand compact:mt-2 compact:text-[14px]">Read more <ArrowRight className="size-4" /></span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section-space" id="guide">
        <div className="wrap grid gap-4 lg:grid-cols-[.8fr_1.2fr] lg:gap-12">
          <div>
            <span className="eyebrow">Before you book</span>
            <h2 className="mb-3.5 mt-2 text-[37px] font-extrabold">
              Travel with confidence
            </h2>
            <p className="text-muted">
              Make informed decisions about your tour operator, travel agency
              and holiday package.
            </p>
            <a
              className="tap mt-4 inline-flex text-[14px] font-extrabold text-brand hover:underline"
              href="https://www.tra.go.ke/"
              target="_blank"
              rel="noopener"
            >
              Visit the Tourism Regulatory Authority ↗
            </a>
          </div>
          <div>
            {faqs.map(([q, a], i) => (
              <details
                key={q}
                open={i === 0}
                className="group border-b border-line py-4"
              >
                <summary className="flex cursor-pointer list-none justify-between gap-4 font-bold after:text-xl after:leading-none after:text-[#65836c] after:content-['+'] group-open:after:content-['−']">
                  {q}
                </summary>
                <p className="mt-2.5 text-sm text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-4" id="business">
        <div className="wrap grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col items-start justify-between gap-5 rounded-[22px] border border-[#fbd1bd] bg-accent-soft p-7 md:p-9">
            <div>
              <span className="eyebrow">For tourism businesses</span>
              <h2 className="mb-2 mt-1.5 text-[clamp(24px,2.4vw,30px)] font-extrabold leading-tight">
                Put your travel business on the map.
              </h2>
              <p className="text-[#665e50]">
                Showcase your services, packages and departure dates to travellers
                searching for their next Kenyan adventure, and receive their
                enquiries by email.
              </p>
            </div>
            <Button asChild>
              <Link href="/get-listed">
                Add your business <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="relative isolate flex flex-col justify-between gap-5 overflow-hidden rounded-[22px] bg-[linear-gradient(120deg,#b83300,#ef4300_55%,#ff6a2b)] p-7 text-white md:p-9">
            <Palmtree className="absolute -bottom-4 right-4 -z-10 size-40 text-white/15" />
            <div>
              <span className="eyebrow text-white/80">Newsletter</span>
              <h2 className="mb-2 mt-1.5 text-[clamp(24px,2.4vw,30px)] font-extrabold leading-tight">
                Get travel ideas &amp; offers from Kenyan operators
              </h2>
              <p className="text-sm text-white/85">
                Occasional emails with new tours, seasonal trips and
                destinations. Unsubscribe any time.
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
              <NewsletterForm source="home" onRed />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHeading({
  eyebrow,
  title,
  text,
  link,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-col items-start justify-between gap-3 md:flex-row md:items-end md:gap-5">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="mt-2 text-[clamp(26px,3.1vw,43px)] font-extrabold">
          {title}
        </h2>
        {text && <p className="mt-2 max-w-[680px] text-muted">{text}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="tap inline-flex items-center gap-1.5 whitespace-nowrap text-[14px] font-extrabold text-brand hover:underline"
        >
          {link.label} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-line bg-paper p-8 text-center text-sm text-muted">
      {text}
    </p>
  );
}
