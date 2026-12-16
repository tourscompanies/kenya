import Form from "next/form";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { Suspense } from "react";
import Image from "next/image";
import { isPrebuiltImage } from "@/lib/image-delivery";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BedDouble, Crown, CalendarDays, CarFront, Compass, Heart, Inbox, MapPin, MessageCircle, Plane, Search, Send, Star, Sun, Trophy, Users,
} from "@/lib/icons";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { getCategories, getCountyStats } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import { countyImage } from "@/lib/fallback-images";
import { categoryHref, formatDate, whatsappFor } from "@/lib/utils";
import { createPublicClient } from "@/lib/supabase/public";
import type { BoardRow, PackageResult } from "@/lib/types";
import { PackageCard } from "@/components/site/package-card";
import { withCovers } from "@/lib/cover";
import { CategoryIcon } from "@/components/site/icons";
import { InitialsCover } from "@/components/site/initials-cover";
import { VerifiedTick } from "@/components/site/verified-tick";
import { getBadges } from "@/lib/badges";
import { myEnquiries, mySaved } from "./data";

const WEATHER_CODES: [number, string][] = [[0, "Sunny"], [2, "Partly cloudy"], [3, "Cloudy"], [48, "Foggy"], [57, "Drizzle"], [67, "Rain"], [77, "Snow"], [82, "Showers"], [99, "Thunderstorms"]];

/** Current weather for a Kenyan town from Open-Meteo (free, no key). Cached for 30 minutes; hidden if it fails. */
async function weatherFor(town: string) {
  try {
    const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(town)}&count=1&countryCode=KE`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(1500) }).then((r) => r.json());
    const g = geo?.results?.[0];
    if (!g) return null;
    const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,weather_code`, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(1500) }).then((r) => r.json());
    const code = Number(w?.current?.weather_code);
    if (!Number.isFinite(w?.current?.temperature_2m)) return null;
    return { temp: Math.round(w.current.temperature_2m), label: WEATHER_CODES.find(([max]) => code <= max)?.[1] ?? "Clear", place: town };
  } catch {
    return null;
  }
}

async function WeatherChip({ town }: { town: string }) {
  const weather = await weatherFor(town);
  if (!weather) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/15 px-4 py-3 ring-1 ring-white/25 backdrop-blur">
      <Sun className="size-8 text-[#ffd76a]" />
      <div><p className="text-2xl font-extrabold leading-none">{weather.temp}°C</p><p className="text-xs text-white/80">{weather.label} in {weather.place}</p></div>
    </div>
  );
}

function greeting() {
  const h = Number(new Date().toLocaleString("en-KE", { hour: "numeric", hour12: false, timeZone: "Africa/Nairobi" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

const STATUS = { new: { label: "Sent, waiting for reply", cls: "bg-[#fff4d9] text-[#8a5a00]", step: 1 }, replied: { label: "Company replied", cls: "bg-[#e3f4f1] text-[#0d9482]", step: 2 }, closed: { label: "Closed", cls: "bg-[#f1f3f0] text-[#54665d]", step: 3 } } as const;

export default async function CustomerHome() {
  // The user id is read from the sign-in token (no database trip), so every query below starts at once,
  // alongside the profile lookup.
  const au = (await getAuthUser())!;
  const supabase = await createClient();
  const [v, enquiries, saved, counties, categories, reviews, featuredRes, boardRes] = await Promise.all([
    getViewer().then((x) => x!),
    myEnquiries(au.id, 50), mySaved(au.id), getCountyStats(), getCategories(),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", au.id),
    // Gold, Platinum and Lifetime members (and businesses featured by staff); Platinum and Lifetime come first.
    supabase.rpc("featured_members", { min_level: 2, lim: 8 }),
    // Current Top 100 leaders (paid bids) for the hero's bid card
    createPublicClient().rpc("rank_board", { p_scope: "overall", p_slug: null, lim: 10, off: 0, p_since: null }),
  ]);
  // Featured packages: staff-featured first, then the best-reviewed partner tours, then the newest.
  const { data: pkgRows } = await createPublicClient().from("packages")
    .select("id, slug, title, summary, destination, travel_style, duration_days, duration_nights, price_from, currency, cover_url, inclusions, is_sample, featured, external_rating, external_reviews, company:companies!inner(name, slug, status)")
    .eq("status", "published").eq("is_sample", false).eq("company.status", "approved")
    .order("featured", { ascending: false }).order("external_reviews", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(8);
  const featuredPackages: PackageResult[] = withCovers(((pkgRows ?? []) as unknown as (Omit<PackageResult, "company_name" | "company_slug" | "next_departure" | "total"> & { company: { name: string; slug: string } })[])
    .map(({ company, ...p }) => ({ ...p, company_name: company.name, company_slug: company.slug, next_departure: null, total: 0 })));
  const leaders = ((boardRes.data ?? []) as BoardRow[]).filter((r) => !r.is_sample);
  type Featured = { id: string; slug: string; name: string; tagline: string | null; logo_url: string | null; cover_url: string | null; category: string | null; location: string | null; plan_level: number };
  const featured = (featuredRes.data ?? []) as Featured[];
  const featuredBadges = await getBadges(featured.map((f) => f.id));

  const ranked = [...counties].sort((a, b) => Number(b.featured) - Number(a.featured) || Number(!!b.image_url) - Number(!!a.image_url) || b.companies - a.companies);
  const places = ranked.slice(0, 8).map((c) => ({ ...c, image: c.image_url ?? countyImage(c.slug, 900) }));
  const hero = places[0];

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = enquiries.filter((e) => e.travel_date && e.travel_date >= today).sort((a, b) => a.travel_date!.localeCompare(b.travel_date!));
  const next = upcoming[0] ?? enquiries[0];
  const title = (e: (typeof enquiries)[number]) => e.package?.title ?? e.hotel?.name ?? e.vehicle?.name ?? e.company?.name ?? "Your enquiry";
  const href = (e: (typeof enquiries)[number]) => (e.package ? `/packages/${e.package.slug}` : e.hotel ? `/hotels/${e.hotel.slug}` : e.vehicle ? `/car-hire/${e.vehicle.slug}` : e.company ? `/companies/${e.company.slug}` : "/dashboard/customer/enquiries");
  // Comes with the enquiry itself, so no extra trip to the database
  const nextImage = next ? (next.package?.cover_url ?? next.hotel?.cover_url ?? next.vehicle?.cover_url ?? next.company?.cover_url ?? null) : null;
  const wa = next ? whatsappFor(next.company?.whatsapp, next.company?.phone) : null;
  const daysTo = next?.travel_date ? Math.max(0, Math.round((new Date(next.travel_date).getTime() - new Date(today).getTime()) / 86_400_000)) : null;
  const replied = enquiries.filter((e) => e.status === "replied").length;
  const first = v.fullName.split(" ")[0] || "traveller";

  const savedCards = saved.slice(0, 6).map((s) => ({
    key: s.id,
    title: s.package?.title ?? s.hotel?.name ?? s.vehicle?.name ?? s.company?.name ?? "Saved item",
    type: s.package ? "Tour" : s.hotel ? "Stay" : s.vehicle ? "Car hire" : "Company",
    href: s.package ? `/packages/${s.package.slug}` : s.hotel ? `/hotels/${s.hotel.slug}` : s.vehicle ? `/car-hire/${s.vehicle.slug}` : s.company ? `/companies/${s.company.slug}` : "/dashboard/customer/saved",
    image: s.package?.cover_url ?? s.hotel?.cover_url ?? s.vehicle?.cover_url ?? s.company?.logo_url ?? null,
  }));

  return (
    <div className="min-w-0 space-y-5 [overflow-wrap:anywhere]">
      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-[#064b43] text-white shadow-[0_12px_28px_-20px_#064b43]">
        {!hero && <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[url('/hero/hero-safari-1024.avif')] bg-cover bg-center" />}
        {hero && <Image src={hero.image} unoptimized={isPrebuiltImage(hero.image)} alt={`${hero.name} County`} fill priority sizes="(max-width:1024px) 100vw, 1150px" className="-z-20 object-cover" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#043e36]/95 via-[#043e36]/70 to-[#043e36]/30 md:to-transparent" />
        <div className="grid grid-cols-1 gap-4 p-4 sm:p-7 xl:p-9 md:grid-cols-[minmax(0,1fr)_minmax(180px,30%)]">
          <div className="min-w-0 max-w-xl">
            <p className="text-sm font-semibold text-[#b9ece3]">{greeting()}, {first}</p>
            <h1 className="mt-1 text-[clamp(30px,4vw,48px)] font-extrabold leading-[1.05] tracking-[-0.03em]">Where to next?</h1>
            <p className="mt-2 text-sm text-white/90">Find a tour, a place to stay or a car for your trip.</p>
            <Form action="/companies" className="mt-4 flex w-full max-w-lg items-center gap-2 rounded-2xl bg-white p-1.5 shadow-[0_16px_32px_-16px_#000]">
              <Search className="ml-2.5 size-5 shrink-0 text-[#8a978e]" />
              <input name="q" placeholder="Search…" aria-label="Search" className="min-w-0 flex-1 bg-transparent px-1 text-base text-[#14231a] outline-none placeholder:text-[#9aa79e]" />
              <button className="h-11 shrink-0 rounded-xl bg-[#EF4300] px-4 text-sm font-bold text-white transition hover:bg-[#d23b00] sm:px-5">Search</button>
            </Form>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {([["/packages", "Tours", Compass], ["/hotels", "Hotels", BedDouble], ["/car-hire", "Car hire", CarFront], [categoryHref("air-charter"), "Flights", Plane]] as const).map(([h, l, Icon]) => (
                <Link prefetch={false} key={h} href={h} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#083c35]/65 px-3 py-2 text-xs font-semibold ring-1 ring-white/25 backdrop-blur transition hover:bg-white hover:text-[#0d9482]">
                  <Icon className="size-4" /> {l}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex min-w-0 flex-col items-stretch justify-between gap-4 md:items-end empty:hidden">
            {/* Weather comes from an outside service: the page shows straight away and this pops in when ready */}
            <Suspense fallback={null}><WeatherChip town={hero?.capital ?? "Nairobi"} /></Suspense>
            {hero && (
              <Link prefetch={false} href={`/counties/${hero.slug}`} className="group rounded-2xl bg-[#04302a]/55 p-3 pr-4 ring-1 ring-white/20 backdrop-blur-md transition hover:bg-[#04302a]/70">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#b9ece3]">Featured destination</p>
                <p className="flex items-center gap-1 text-lg font-extrabold">{hero.name} County <ArrowUpRight className="size-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></p>
                <p className="text-xs text-white/75">{hero.companies} companies · {hero.hotels} stays · {hero.tours} tours</p>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {([
          ["/dashboard/customer/enquiries", "Trips & enquiries", enquiries.length, Inbox, "bg-[#e3f4f1] text-[#0d9482]"],
          ["/dashboard/customer/enquiries", "Replies received", replied, MessageCircle, "bg-[#e8f1fe] text-[#2f6fd6]"],
          ["/dashboard/customer/saved", "Saved places", saved.length, Heart, "bg-[#fdeee6] text-[#EF4300]"],
          ["/dashboard/customer/reviews", "Reviews written", reviews.count ?? 0, Star, "bg-[#fff4d9] text-[#b26b00]"],
        ] as const).map(([h, l, val, Icon, tone]) => (
          <Link prefetch={false} key={l} href={h} className="group flex flex-col items-start gap-2 xl:flex-row xl:items-center xl:gap-3 rounded-2xl bg-white p-3 ring-1 sm:p-4 ring-[#e7ece5] shadow-[0_1px_2px_#0b2a1c0a,0_8px_24px_-18px_#0b2a1c40] transition hover:-translate-y-0.5">
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
            <span className="min-w-0"><span className="block text-2xl font-extrabold leading-none">{val}</span><span className="block mt-1 text-xs font-semibold leading-tight text-[#54665d]">{l}</span></span>
          </Link>
        ))}
      </div>


      {/* Top 100: the businesses travellers can trust first */}
      <section className="rounded-[24px] bg-white p-5 shadow-[0_1px_2px_#3b2a1a08,0_14px_30px_-22px_#3b2a1a40] ring-1 ring-[#efebe4] sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2.5 text-xl font-bold"><span className="grid size-9 place-items-center rounded-full bg-[#EF4300] text-white"><Trophy className="size-4" /></span>Top 100 companies in Kenya</h2>
            <p className="mt-1 text-sm text-[#737a75]">The businesses leading Kenya’s Top 100 board right now.</p>
          </div>
          <Link prefetch={false} href="/top-100-companies" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#fdeee6] px-4 text-sm font-bold text-[#c23700] hover:bg-[#EF4300] hover:text-white">See the full Top 100 <ArrowRight className="size-4" /></Link>
        </div>
        {leaders.length ? (
          <ol className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {leaders.slice(0, 9).map((r) => (
              <li key={r.company_id}>
                <Link prefetch={false} href={`/companies/${r.slug}`} className="group flex items-center gap-3 rounded-2xl bg-[#faf8f5] p-3 ring-1 ring-[#efebe4] transition hover:-translate-y-0.5 hover:bg-white hover:ring-[#0d9482]/40">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${r.place === 1 ? "bg-[#f4b400] text-[#3d2600]" : r.place <= 3 ? "bg-[#0D9482] text-white" : "bg-white text-[#3c4440] ring-1 ring-[#e9e5dd]"}`}>{r.place}</span>
                  <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#e3f4f1] text-sm font-bold text-[#0d9482]">
                    {r.logo_url ? <Image src={r.logo_url} unoptimized={isPrebuiltImage(r.logo_url)} alt="" fill sizes="44px" className="object-cover" /> : r.name.slice(0, 1)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm group-hover:text-[#0d9482]">{r.name}</strong>
                    <span className="block truncate text-xs text-[#737a75]">{[r.category, r.location].filter(Boolean).join(" · ") || "Kenya"}</span>
                  </span>
                  <ArrowUpRight className="size-4 shrink-0 text-[#a7aaa4] group-hover:text-[#0d9482]" />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-2xl bg-[#faf8f5] p-5 text-center text-sm text-[#737a75]">The Top 100 board is opening. <Link prefetch={false} href="/companies" className="font-semibold text-[#0b6e61] underline">Browse all companies</Link></p>
        )}
      </section>

      {/* Featured packages */}
      {featuredPackages.length > 0 && (
        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2.5 text-xl font-bold"><span className="grid size-9 place-items-center rounded-full bg-[#0D9482] text-white"><Compass className="size-4" /></span>Featured packages</h2>
              <p className="mt-1 text-sm text-[#737a75]">Hand-picked safaris, day trips and holidays across Kenya.</p>
            </div>
            <Link prefetch={false} href="/packages" className="text-sm font-bold text-[#0b6e61] hover:underline">All packages →</Link>
          </div>
          <div className="phone-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{featuredPackages.map((p) => <PackageCard key={p.id} p={p} />)}</div>
        </section>
      )}

      {/* Featured businesses (paid placement, clearly labelled) */}
      {featured.length > 0 && (
        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-extrabold"><Crown className="size-5 text-[#e0a100]" /> Featured businesses</h2>
              <p className="text-sm text-[#54665d]">Gold and Platinum members, picked for travellers planning a trip.</p>
            </div>
            <span className="shrink-0 rounded-full bg-[#fff4d9] px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#8a5a00]">Sponsored</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {featured.slice(0, 8).map((f) => {
              const b = featuredBadges.get(f.id);
              return (
                <Link prefetch={false} key={f.id} href={`/companies/${f.slug}`} className="group overflow-hidden rounded-[22px] bg-white ring-1 ring-[#f1d58a] shadow-[0_10px_28px_-20px_#e0a100] transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-20px_#e0a100]">
                  <div className="relative h-32 bg-[linear-gradient(135deg,#064b43,#0d9482)]">
                    {f.cover_url ? <Image src={f.cover_url} unoptimized={isPrebuiltImage(f.cover_url)} alt="" fill sizes="(max-width:639px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-105" /> : <InitialsCover name={f.name} size="sm" />}
                    <span className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold uppercase tracking-wider shadow ${f.plan_level >= 3 ? "bg-[#14231a] text-[#f4d27a]" : "bg-[linear-gradient(135deg,#ffd76a,#f4b400)] text-[#3d2600]"}`}><Crown className="size-3" /> {f.plan_level >= 3 ? "Platinum" : "Gold"}</span>
                  </div>
                  <div className="-mt-7 px-4 pb-4">
                    <span className="relative grid size-14 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-[#e3f4f1] text-lg font-extrabold text-[#0d9482] shadow">
                      {f.logo_url ? <Image src={f.logo_url} unoptimized={isPrebuiltImage(f.logo_url)} alt="" fill sizes="56px" className="object-cover" /> : f.name.slice(0, 1)}
                    </span>
                    <strong className="mt-2 flex items-center gap-1 group-hover:text-[#0d9482]"><span className="line-clamp-1">{f.name}</span>{b?.verified && <VerifiedTick size={16} />}</strong>
                    <p className="line-clamp-1 text-xs text-[#54665d]">{f.tagline ?? [f.category, f.location].filter(Boolean).join(" · ")}</p>
                    <p className="mt-2 flex items-center gap-1 text-xs text-[#54665d]"><MapPin className="size-3.5 shrink-0 text-[#EF4300]" /><span className="truncate">{[f.category, f.location].filter(Boolean).join(" · ") || "Kenya"}</span></p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Next trip + recent */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className="min-w-0 overflow-hidden rounded-[28px] bg-white ring-1 ring-[#e7ece5] shadow-[0_1px_2px_#0b2a1c0a,0_8px_24px_-18px_#0b2a1c40]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-5 sm:px-6">
            <h2 className="text-lg font-extrabold">{upcoming.length ? "Your next trip" : "Latest request"}</h2>
            <Link prefetch={false} href="/dashboard/customer/enquiries" className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f0] px-3 py-1 text-xs font-bold text-[#0d9482] hover:bg-[#0d9482] hover:text-white">All trips <ArrowUpRight className="size-3.5" /></Link>
          </div>
          {next ? (
            <div className="grid gap-4 p-4 sm:p-6 md:grid-cols-[minmax(140px,32%)_minmax(0,1fr)]">
              <Link prefetch={false} href={href(next)} className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-[#e3f4f1] md:aspect-auto md:min-h-[200px]">
                {nextImage ? <Image src={nextImage} unoptimized={isPrebuiltImage(nextImage)} alt="" fill sizes="220px" className="object-cover" /> : <InitialsCover name={title(next)} size="sm" />}
                {daysTo != null && <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#EF4300] shadow">{daysTo === 0 ? "Today!" : `In ${daysTo} day${daysTo === 1 ? "" : "s"}`}</span>}
              </Link>
              <div className="flex min-w-0 flex-col">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#9aa79e]">{next.kind === "booking" ? "Booking request" : "Enquiry"} · {next.company?.name}</span>
                <Link prefetch={false} href={href(next)} className="mt-1 text-xl font-extrabold leading-snug hover:text-[#0d9482]">{title(next)}</Link>
                <div className="mt-3 flex flex-wrap gap-2 text-sm text-[#56645b]">
                  {next.travel_date && <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f4f6f1] px-2.5 py-1"><CalendarDays className="size-4 text-[#0d9482]" /> {formatDate(next.travel_date)}</span>}
                  {next.travellers && <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f4f6f1] px-2.5 py-1"><Users className="size-4 text-[#0d9482]" /> {next.travellers} travellers</span>}
                </div>
                {/* Progress: sent → replied → closed */}
                <ol className="mt-5 grid grid-cols-3 gap-2 text-xs font-bold">
                  {["Request sent", "Company replied", "Closed"].map((s, i) => {
                    const step = STATUS[next.status as keyof typeof STATUS]?.step ?? 1;
                    return (
                      <li key={s} className={i < step ? "text-[#0d9482]" : "text-[#a3afa6]"}>
                        <span className={`mb-1.5 block h-1.5 rounded-full ${i < step ? "bg-[#0d9482]" : "bg-[#e7ece5]"}`} />
                        {s}
                      </li>
                    );
                  })}
                </ol>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  {wa && (
                    <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hello ${next.company?.name}, about my request: ${title(next)}`)}`} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#25d366] px-4 text-sm font-bold text-white hover:bg-[#1ebe5b]"><WhatsAppIcon className="size-4" /> Chat on WhatsApp</a>
                  )}
                  <Link prefetch={false} href={href(next)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#f1f5f0] px-4 text-sm font-bold text-[#0d9482] hover:bg-[#d5eee9]">View listing <ArrowRight className="size-4" /></Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="m-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#dbe3d8] bg-[#fafbf9] px-6 py-10 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-[#e3f4f1] text-[#0d9482]"><Send className="size-6" /></span>
              <p className="text-lg font-extrabold">Plan your first trip</p>
              <p className="max-w-sm text-sm text-[#54665d]">Send an enquiry from any tour, hotel or car while signed in and it will show up here with its status.</p>
              <Link prefetch={false} href="/packages" className="mt-1 inline-flex h-11 items-center gap-2 rounded-xl bg-[#0d9482] px-5 text-sm font-bold text-white hover:bg-[#0b7b6c]">Browse tours <ArrowRight className="size-4" /></Link>
            </div>
          )}
        </section>

        <section className="min-w-0 rounded-[28px] bg-white p-5 sm:p-6 ring-1 ring-[#e7ece5] shadow-[0_1px_2px_#0b2a1c0a,0_8px_24px_-18px_#0b2a1c40]">
          <h2 className="mb-3 text-lg font-extrabold">Recent requests</h2>
          {enquiries.length ? (
            <ul className="-mx-2 space-y-1">
              {enquiries.slice(0, 5).map((e) => {
                const st = STATUS[e.status as keyof typeof STATUS] ?? STATUS.new;
                return (
                  <li key={e.id}>
                    <Link prefetch={false} href="/dashboard/customer/enquiries" className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[#f5f8f4]">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f4f6f1] text-[#0d9482]">{e.hotel ? <BedDouble className="size-5" /> : e.vehicle ? <CarFront className="size-5" /> : <Compass className="size-5" />}</span>
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate text-sm">{title(e)}</strong>
                        <span className="block truncate text-xs text-[#54665d]">{e.company?.name} · {formatDate(e.created_at.slice(0, 10))}</span>
                        <span className={`mt-1 inline-block rounded-full px-2 py-1 text-xs font-semibold sm:hidden ${st.cls}`}>{st.label}</span>
                        <span aria-hidden className="mt-2 grid max-w-[220px] grid-cols-3 gap-1">{[1, 2, 3].map((k) => <span key={k} className={`h-1.5 rounded-full ${st.step >= k ? "bg-[#0d9482]" : "bg-[#e7ece5]"}`} />)}</span>
                      </span>
                      <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-extrabold sm:block ${st.cls}`}>{st.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl bg-[#fafbf9] p-6 text-center text-sm text-[#54665d]">Nothing yet. Your enquiries and booking requests will appear here.</p>
          )}
        </section>
      </div>

      {/* Saved */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div><h2 className="text-xl font-extrabold">Saved for later</h2><p className="text-sm text-[#54665d]">Places you tapped the heart on.</p></div>
          {saved.length > 0 && <Link prefetch={false} href="/dashboard/customer/saved" className="text-sm font-bold text-[#0d9482] hover:underline">View all {saved.length} →</Link>}
        </div>
        {savedCards.length ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            {savedCards.map((s) => (
              <Link prefetch={false} key={s.key} href={s.href} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-[#e7ece5] transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-20px_#0b2a1c59]">
                <div className="relative aspect-[4/3] bg-[#e3f4f1]">
                  {s.image ? <Image src={s.image} unoptimized={isPrebuiltImage(s.image)} alt="" fill sizes="(max-width:768px) 50vw, 16vw" className="object-cover transition duration-500 group-hover:scale-105" /> : <InitialsCover name={s.title} size="sm" />}
                  <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white text-[#EF4300] shadow"><Heart className="size-3.5 fill-current" /></span>
                </div>
                <div className="p-3"><span className="text-xs font-extrabold uppercase tracking-wider text-[#9aa79e]">{s.type}</span><strong className="line-clamp-2 block text-sm leading-snug">{s.title}</strong></div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 ring-1 ring-[#e7ece5]">
            <p className="flex items-center gap-3 text-sm text-[#56645b]"><span className="grid size-10 place-items-center rounded-full bg-[#fdeee6] text-[#EF4300]"><Heart className="size-5" /></span> Tap the heart on any tour, hotel or company to keep it here.</p>
            <Link prefetch={false} href="/companies" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#EF4300] px-4 text-sm font-bold text-white hover:bg-[#d23b00]">Start exploring <ArrowRight className="size-4" /></Link>
          </div>
        )}
      </section>

      {/* Destinations */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div><h2 className="text-xl font-extrabold">Popular destinations</h2><p className="text-sm text-[#54665d]">Counties travellers are planning trips to.</p></div>
          <Link prefetch={false} href="/counties" className="text-sm font-bold text-[#0d9482] hover:underline">All 47 counties →</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {places.slice(1, 8).map((c, i) => (
            <Link prefetch={false} key={c.slug} href={`/counties/${c.slug}`} className={`group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[24px] p-4 text-white ${i === 0 ? "md:col-span-2 md:aspect-auto" : ""}`}>
              <Image src={c.image} unoptimized={isPrebuiltImage(c.image)} alt={`${c.name} County`} fill sizes="(max-width:768px) 50vw, 25vw" className="-z-20 object-cover transition duration-700 group-hover:scale-105" />
              <span className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,transparent_35%,#061d0fdd_100%)]" />
              <span className="mb-auto inline-flex w-fit items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-[#14231a]"><MapPin className="size-3 text-[#EF4300]" /> {c.capital ?? c.name}</span>
              <strong className="text-lg font-extrabold leading-tight">{c.name}</strong>
              <span className="text-xs text-white/80">{c.companies} companies · {c.hotels} stays</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="min-w-0 rounded-[28px] bg-white p-5 sm:p-6 ring-1 ring-[#e7ece5]">
        <h2 className="text-xl font-extrabold">Find the right specialist</h2>
        <p className="mb-4 text-sm text-[#54665d]">Browse businesses by what you need.</p>
        <div className="flex flex-wrap gap-2.5">
          {categories.map((c) => (
            <Link prefetch={false} key={c.slug} href={categoryHref(c.slug)} className="group inline-flex items-center gap-2 rounded-2xl bg-[#f6f8f4] px-3.5 py-2.5 text-sm font-semibold ring-1 ring-[#eef2ec] transition hover:bg-[#0d9482] hover:text-white">
              <span className="grid size-8 place-items-center rounded-lg bg-white text-[#0d9482] group-hover:bg-white/20 group-hover:text-white"><CategoryIcon name={c.icon} className="size-4" /></span>
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Help banner */}
      <section className="relative isolate overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,#b83300,#ef4300_60%,#ff6a2b)] p-6 text-white md:p-8">
        <Users className="absolute -bottom-6 right-6 -z-10 size-40 text-white/10" aria-hidden />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl"><h2 className="text-2xl font-extrabold">Not sure where to start?</h2><p className="mt-1 text-white/85">Local travel experts know their counties inside out. Message one directly for ideas and advice.</p></div>
          <Link prefetch={false} href="/experts" className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 text-sm font-extrabold text-[#EF4300] hover:bg-[#fdeee6]">Talk to a travel expert <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </div>
  );
}
