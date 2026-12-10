import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  Building2,
  CarFront,
  Compass,
  Globe,
  MapPin,
  MessageSquare,
  Palmtree,
  Plane,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SponsoredTop } from "@/components/site/sponsored-top";
import { HeroSearch } from "@/components/site/home/hero-search";
import { DestinationCarousel } from "@/components/site/home/destination-carousel";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { durationLabel, formatKes } from "@/lib/utils";
import { CompanyCard } from "@/components/site/company-card";
import { PackageCard } from "@/components/site/package-card";
import { CategoryIcon } from "@/components/site/icons";
import { createClient } from "@/lib/supabase/server";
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

export default async function HomePage() {
  const supabase = await createClient();
  const [
    categories,
    locations,
    companiesRes,
    packagesRes,
    counties,
    hotelsRes,
    vehiclesRes,
    dealsRes,
  ] = await Promise.all([
    getCategories(),
    getLocations(),
    supabase.rpc("search_companies", { lim: 6 }),
    supabase.rpc("search_packages", { lim: 6 }),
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
    supabase.rpc("search_packages", { only_featured: true, lim: 3 }),
  ]);
  const deals = ((dealsRes.data ?? []) as PackageResult[]).length
    ? (dealsRes.data as PackageResult[])
    : ((packagesRes.data ?? []) as PackageResult[]).slice(0, 3);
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
  const companies = (companiesRes.data ?? []) as CompanyResult[];
  const packages = (packagesRes.data ?? []) as PackageResult[];
  const iconFor = (slug: string | null) =>
    categories.find((c) => c.slug === slug)?.icon;
  const hasSamples =
    companies.some((c) => c.is_sample) || packages.some((p) => p.is_sample);

  return (
    <>
      <section
        aria-labelledby="hero-title"
        className="relative isolate overflow-hidden bg-[#f4f7f2]"
      >
        {/* Soft, mirrored and blurred copy of the photo continues the scene to the right edge (out-of-focus acacia and savanna) */}
        <div className="absolute inset-0 -z-20 hidden overflow-hidden md:block" aria-hidden>
          <Image src="/hero-safari.webp" alt="" fill sizes="60vw" className="-scale-x-100 object-cover blur-[14px]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#f4f7f2_0%,#f4f7f2_38%,#f4f7f200_58%)]" />
        </div>
        {/* Sharp photo, shifted left so the travellers sit between the text and the offer card */}
        <div className="absolute inset-y-0 left-0 right-0 -z-10 overflow-hidden md:-left-[16%] md:right-[18%] 2xl:right-[13%]">
          <Image
            src="/hero-safari.webp"
            alt="Two travellers on a rock watching elephants, zebras and hot-air balloons over the savanna"
            fill
            priority
            sizes="(max-width:768px) 100vw, 90vw"
            className="object-cover object-[78%_center] md:object-[50%_38%] md:[mask-image:linear-gradient(90deg,transparent_0%,transparent_50%,#000_62%,#000_90%,transparent_100%)]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#f4f7f2f2_0%,#f4f7f2d9_58%,#f4f7f2_100%)] md:hidden" />
        </div>
        <div className="wrap relative grid items-center pb-28 pt-6 md:pb-28 md:pt-7">
          <div className="md:max-w-[46%] xl:max-w-[44%]">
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
              className="text-[clamp(34px,4.1vw,60px)] font-extrabold leading-[1.04] text-[#0f2418]"
            >
              Explore Kenya,
              <br />
              Create{" "}
              <span className="relative inline-block italic text-accent">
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
            <p className="mt-4 max-w-[520px] text-[15px] leading-[1.65] text-[#41564a] md:text-[16px]">
              Find safari operators, travel agencies, hotels and car hire across
              all 47 counties. Compare options and enquire directly, with no
              booking fees.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/counties"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white shadow-[0_10px_24px_-10px_#118743] transition hover:bg-[#0c7037]"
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
                    alt=""
                    width={42}
                    height={42}
                    className="size-[42px] rounded-full object-cover ring-[3px] ring-white"
                  />
                ))}
              </span>
              <span className="font-semibold text-ink">{TRUST_LINE}</span>
            </div>
          </div>
        </div>
        <div className="absolute bottom-[130px] right-4 z-[6] hidden w-[190px] rotate-2 rounded-2xl bg-white p-4 text-center shadow-[0_20px_40px_-14px_#0b2a1c80] lg:block xl:right-10">
          <span className="flex items-center justify-center gap-1 text-xs font-bold text-accent">
            <Sparkles className="size-3.5" /> Free for travellers
          </span>
          <strong className="mt-1 block text-[26px] font-extrabold leading-tight text-brand">
            No booking fees
          </strong>
          <span className="text-sm text-muted">
            Enquire straight with the operator
          </span>
        </div>
      </section>

      <div className="wrap relative z-[5] -mt-20">
        <HeroSearch
          counties={[...counties]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((c) => ({ slug: c.slug, name: c.name }))}
          categories={categories}
        />
      </div>

      <section className="pb-10 pt-12 md:pt-14" id="destinations">
        <div className="wrap">
          <div className="mb-10"><SponsoredTop scope="overall" where="tour companies in Kenya" /></div>
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="flex items-center gap-3 text-[clamp(26px,2.8vw,36px)] font-extrabold">
              Popular destinations{" "}
              <Plane className="size-6 -rotate-12 text-brand/60" />
            </h2>
            <Link
              href="/counties"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-bold text-brand hover:underline"
            >
              View all 47 counties <ArrowRight className="size-4" />
            </Link>
          </div>
          <DestinationCarousel counties={popular} />
        </div>
      </section>

      <section className="pb-10" id="deals">
        <div className="wrap grid gap-4 lg:grid-cols-[1.15fr_2fr]">
          <Link
            href="/packages"
            className="group relative isolate flex min-h-[250px] flex-col overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#0b5a2e,#118743_55%,#1aa057)] p-7 text-white"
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
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#bfe3cb]">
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
          <div className="grid gap-4 sm:grid-cols-3">
            {deals.map((p, i) => (
              <Link
                key={p.id}
                href={`/packages/${p.slug}`}
                className="group flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_8px_26px_-16px_#0b2a1c66] ring-1 ring-[#e9ece6] transition hover:-translate-y-0.5"
              >
                <div className="relative h-[150px] bg-brand-mint">
                  {p.cover_url && (
                    <Image
                      src={p.cover_url}
                      alt={p.title}
                      fill
                      sizes="(max-width:640px) 100vw, 22vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  )}
                  <span
                    className={`absolute left-3 top-3 rounded-md px-2 py-0.5 text-[11px] font-bold text-white ${["bg-brand", "bg-accent", "bg-[#5b45c9]"][i % 3]}`}
                  >
                    {p.is_sample ? "Sample offer" : "Featured"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <strong className="line-clamp-1">{p.title}</strong>
                  <span className="text-xs text-muted">
                    {durationLabel(p.duration_days, p.duration_nights)}
                    {p.destination ? ` · ${p.destination}` : ""}
                  </span>
                  <span className="mt-2 text-lg font-extrabold text-accent">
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

      <section className="pb-10">
        <div className="wrap grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {[
            [
              ShieldCheck,
              "Licence information",
              "Check before you book",
              "bg-[#e6f3ea] text-brand",
            ],
            [
              MessageSquare,
              "Direct enquiries",
              "Talk to the operator",
              "bg-[#fdeaea] text-accent",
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
            [
              Star,
              "Handpicked listings",
              "Featured by our team",
              "bg-[#ece9fb] text-[#5b45c9]",
            ],
          ].map(([Icon, t, d, tone]) => {
            const I = Icon as typeof ShieldCheck;
            return (
              <div
                key={t as string}
                className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-[#e9ece6]"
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

      <section className="pb-6">
        <div className="wrap">
          <div className="relative isolate grid items-center gap-6 overflow-hidden rounded-[24px] bg-[linear-gradient(120deg,#8f1218,#cf2028_55%,#e2474e)] p-7 text-white md:grid-cols-[1.2fr_1fr] md:p-10">
            <Palmtree className="absolute -bottom-4 right-4 -z-10 size-40 text-white/15" />
            <div>
              <h2 className="text-[clamp(26px,2.8vw,36px)] font-extrabold leading-tight">
                Get travel ideas &amp; offers from Kenyan operators
              </h2>
              <p className="mt-2 text-sm text-white/85">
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

      <section className="py-12 md:py-14" id="categories">
        <div className="wrap">
          <SectionHeading
            eyebrow="Find your travel style"
            title="Explore by category"
            text="Whatever your journey looks like, start with the right travel specialist."
            link={{ href: "/companies", label: "Browse all companies" }}
          />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/companies?cat=${c.slug}`}
                className="flex min-h-[130px] flex-col items-start rounded-xl border border-line bg-white px-4 py-5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-soft md:min-h-[150px]"
              >
                <span className="mb-3.5 grid size-[43px] place-items-center rounded-[11px] bg-[#eaf0e8] text-brand">
                  <CategoryIcon name={c.icon} className="size-6" />
                </span>
                <strong className="text-sm">{c.name}</strong>
                <small className="mt-1 text-[11px] text-muted">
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

      <section className="bg-white py-12 md:py-[70px]" id="experiences">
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
                  <div className="grid gap-[18px] md:grid-cols-2 xl:grid-cols-3">
                    {companies.map((c) => (
                      <CompanyCard
                        key={c.id}
                        c={c}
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
                  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
                  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
                  <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
            <p className="mt-6 text-center text-[11px] text-[#6d796e]">
              Listings marked “Sample” are fictional examples, not licensed or
              verified businesses.
            </p>
          )}
        </div>
      </section>

      <section className="py-12 md:py-14" id="plan">
        <div className="wrap grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[
              [
                "/packages",
                "Tour packages",
                "Safaris, beach and city trips",
                Compass,
              ],
              [
                "/hotels",
                "Hotels & lodges",
                "Camps, lodges and resorts",
                BedDouble,
              ],
              ["/car-hire", "Car hire", "4x4s, vans and self-drive", CarFront],
              [
                "/companies",
                "Tour companies",
                "Operators and agencies",
                Building2,
              ],
              ["/experts", "Travel experts", "Local guides by county", Users],
              ["/top-companies", "Top 100", "Ranked company boards", Trophy],
            ].map(([href, t, d, I]) => {
              const Icon = I as typeof Compass;
              return (
                <Link
                  key={href as string}
                  href={href as string}
                  className="group rounded-[22px] border border-[#e6e9e2] bg-white p-5 shadow-[0_6px_20px_-12px_#1b3a2a40] transition hover:-translate-y-0.5 hover:border-brand"
                >
                  <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-brand-mint text-brand transition group-hover:bg-brand group-hover:text-white">
                    <Icon className="size-6" />
                  </span>
                  <strong className="block text-[15px]">{t as string}</strong>
                  <span className="text-xs text-muted">{d as string}</span>
                </Link>
              );
            })}
          </div>
          <Link
            href="/counties"
            className="group relative isolate flex min-h-[260px] overflow-hidden rounded-[28px] bg-brand-deep p-7 text-white"
          >
            <svg
              viewBox="0 0 200 200"
              aria-hidden
              className="absolute -right-10 -top-6 -z-10 h-[120%] text-white/10 transition duration-500 group-hover:scale-105"
            >
              <path
                fill="currentColor"
                d="M62 18l38 4 26 18 30 2 10 22-6 26 14 26-4 24-22 14-12 26-30 4-14-14-24-6-10-22-22-10 2-26 12-22-6-24 8-22z"
              />
            </svg>
            <div className="mt-auto">
              <span className="eyebrow text-[#bfe3cb]">Explore by county</span>
              <h2 className="mt-2 text-3xl font-extrabold">All 47 counties</h2>
              <p className="mt-1 max-w-sm text-sm text-white/80">
                Flags, county headquarters and everything listed in each county,
                from Mombasa to Turkana.
              </p>
              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand">
                Browse counties <ArrowRight className="size-4" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="pb-12 md:pb-14">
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
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-[13px] font-semibold text-[#3d5748] hover:bg-brand-mint"
                >
                  <MapPin className="size-4" /> {l.name} →
                </Link>
              ))}
          </div>
        </div>
      </section>

      <section className="pb-12 md:pb-14" id="quote">
        <div className="wrap">
          <div className="relative grid items-center gap-8 overflow-hidden rounded-[20px] bg-brand p-7 text-white md:p-11 lg:grid-cols-[1.2fr_.8fr]">
            <div>
              <span className="eyebrow text-white">
                One trip. More options.
              </span>
              <h2 className="my-3 text-[clamp(30px,3.3vw,46px)] font-extrabold">
                Not sure which company to choose?
              </h2>
              <p className="mb-6 max-w-[540px] text-[#d4e2d6]">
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
                  <b className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-[13px]">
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

      <section className="pb-12 md:pb-14" id="guide">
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
              className="mt-4 inline-flex text-[13px] font-extrabold text-brand hover:underline"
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
        <div className="wrap flex flex-col items-start justify-between gap-6 rounded-[14px] border border-[#f1d0d2] bg-accent-soft p-6 md:flex-row md:items-center md:p-9">
          <div>
            <span className="eyebrow">For tourism businesses</span>
            <h2 className="mb-2 mt-1.5 text-[29px] font-extrabold">
              Put your travel business on the map.
            </h2>
            <p className="max-w-[700px] text-[#665e50]">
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
        <h2 className="mt-2 text-[clamp(29px,3.1vw,43px)] font-extrabold">
          {title}
        </h2>
        {text && <p className="mt-2 max-w-[680px] text-muted">{text}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-extrabold text-brand hover:underline"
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
