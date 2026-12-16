"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, BedDouble, CarFront, ChevronDown, Compass, Newspaper, Handshake, Hourglass, MapPin, Star, Users, Trophy, Route, Sparkles, ShoppingBag, Mountain } from "@/lib/icons";
import { CategoryIcon } from "./icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { BedDoubleIcon, Building03Icon, Car01Icon, ChampionIcon, GridViewIcon, Location01Icon, TravelBagIcon } from "@hugeicons/core-free-icons";

/** Menu icons from the Hugeicons stroke-rounded set, the same family the Magies site uses. */
const MENU_ICONS: Record<string, IconSvgElement> = { companies: Building03Icon, packages: TravelBagIcon, destinations: Location01Icon, stays: BedDoubleIcon, cars: Car01Icon, more: GridViewIcon };
function MenuIcon({ icon, size = 18, className }: { icon: IconSvgElement; size?: number; className?: string }) {
  return <HugeiconsIcon icon={icon} size={size} strokeWidth={1.6} color="currentColor" className={className} aria-hidden />;
}
import { cn, categoryHref } from "@/lib/utils";

type Cat = { slug: string; name: string; description: string | null; icon: string | null };
type County = { slug: string; name: string; flag_url: string | null; tours: number; companies: number; hotels: number; vehicles: number };

const linkCls = "flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-semibold text-[#2c3e33] hover:bg-brand-mint hover:text-brand";
const head = "mb-2 px-2.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[#8a978d]";

export function MegaMenu({ categories, counties, styles }: { categories: Cat[]; counties: County[]; styles: string[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const path = usePathname();
  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const enter = (id: string) => { if (timer.current) clearTimeout(timer.current); setOpen(id); };
  const leave = () => { timer.current = setTimeout(() => setOpen(null), 150); };

  const popular = [...counties].sort((a, b) => b.tours + b.companies - (a.tours + a.companies)).slice(0, 12);
  const byTours = [...counties].sort((a, b) => b.tours - a.tours || b.companies - a.companies).slice(0, 6);
  const byHotels = [...counties].sort((a, b) => b.hotels - a.hotels).slice(0, 8);
  const byCars = [...counties].sort((a, b) => b.vehicles - a.vehicles || b.companies - a.companies).slice(0, 8);
  const flag = (c: County) => c.flag_url ? <Image src={c.flag_url} alt="" width={24} height={16} className="h-4 w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-line" /> : <MapPin className="size-4 text-brand" />;

  const menus: { id: string; label: string; href: string; panel: React.ReactNode }[] = [
    {
      id: "companies", label: "Tour Companies", href: "/companies",
      panel: (
        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <div>
            <p className={head}>Browse by category</p>
            <div className="grid grid-cols-2 gap-1 xl:grid-cols-3">
              {categories.map((c) => (
                <Link key={c.slug} href={categoryHref(c.slug)} className="flex gap-3 rounded-xl p-2.5 hover:bg-brand-mint">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e3f4f1] text-brand"><CategoryIcon name={c.icon ?? "compass"} className="size-5" /></span>
                  <span><strong className="block text-sm">{c.name} in Kenya</strong>{c.description && <span className="line-clamp-1 text-xs text-muted">{c.description}</span>}</span>
                </Link>
              ))}
            </div>
          </div>
          <Promo title="Run a tourism business?" text="List your company free and get enquiries straight from travellers." href="/get-listed" cta="Get listed" />
        </div>
      ),
    },
    {
      id: "packages", label: "Packages", href: "/packages",
      panel: (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr_1fr_280px]">
          <div>
            <p className={head}>Travel style</p>
            {styles.map((s) => <Link key={s} href={`/packages?style=${encodeURIComponent(s)}`} className={linkCls}><Compass className="size-4 text-brand" />{s}</Link>)}
            <Link href="/packages" className={linkCls}><ArrowRight className="size-4 text-brand" />All packages</Link>
          </div>
          <div>
            <p className={head}>Trip length</p>
            {[["3", "Up to 3 days"], ["7", "Up to a week"], ["14", "Up to 2 weeks"]].map(([d, l]) => <Link key={d} href={`/packages?max_days=${d}`} className={linkCls}><Hourglass className="size-4 text-brand" />{l}</Link>)}
            <p className={`${head} mt-4`}>Join a group</p>
            <Link href="/group-safaris" className={linkCls}><Users className="size-4 text-brand" />Group joining safaris</Link>
            <Link href="/hikes" className={linkCls}><Mountain className="size-4 text-brand" />Group hikes</Link>
          </div>
          <div>
            <p className={head}>Tours by county</p>
            {byTours.map((c) => <Link key={c.slug} href={`/packages/${c.slug}`} className={linkCls}>{flag(c)}{c.name}</Link>)}
          </div>
          <Promo title="Need a custom safari?" text="Tell us where you want to go, when you can travel and your budget." href="/plan-safari" cta="Plan a safari" />
        </div>
      ),
    },
    {
      id: "destinations", label: "Destinations", href: "/counties",
      panel: (
        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <div>
            <p className={head}>Popular counties</p>
            <div className="grid grid-cols-2 gap-1 md:grid-cols-3 xl:grid-cols-4">
              {popular.map((c) => (
                <Link key={c.slug} href={`/counties/${c.slug}`} className={linkCls}>
                  {flag(c)}
                  <span className="min-w-0"><span className="block truncate">{c.name}</span><span className="block text-xs font-normal text-muted">{c.tours} tours · {c.companies} companies</span></span>
                </Link>
              ))}
            </div>
          </div>
          <Promo title="All 47 counties" text="Flags, county headquarters and everything listed in each county." href="/counties" cta="Explore counties" />
        </div>
      ),
    },
    {
      id: "stays", label: "Hotels", href: "/hotels",
      panel: (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr_280px]">
          <div>
            <p className={head}>By rating</p>
            {[["5", "5-star hotels"], ["4", "4 stars and up"], ["3", "3 stars and up"]].map(([s, l]) => <Link key={s} href={`/hotels?stars=${s}`} className={linkCls}><Star className="size-4 text-[#f4b400]" />{l}</Link>)}
            <Link href="/hotels" className={linkCls}><BedDouble className="size-4 text-brand" />All hotels & lodges</Link>
          </div>
          <div>
            <p className={head}>Hotels by county</p>
            <div className="grid grid-cols-2 gap-1">{byHotels.map((c) => <Link key={c.slug} href={`/hotels/${c.slug}`} className={linkCls}>{flag(c)}{c.name}</Link>)}</div>
          </div>
          <Promo title="Lodges, camps & resorts" text="Places to stay listed by the businesses that run them." href="/hotels" cta="Browse stays" />
        </div>
      ),
    },
    {
      id: "cars", label: "Car Hire", href: "/car-hire",
      panel: (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr_280px]">
          <div>
            <p className={head}>Car hire</p>
            <Link href="/car-hire" className={linkCls}><CarFront className="size-4 text-brand" />All vehicles</Link>
            <Link href={categoryHref("car-hire-transfers")} className={linkCls}><Users className="size-4 text-brand" />Car hire & transfer companies</Link>
          </div>
          <div>
            <p className={head}>Car hire by county</p>
            <div className="grid grid-cols-2 gap-1">{byCars.map((c) => <Link key={c.slug} href={`/car-hire/${c.slug}`} className={linkCls}>{flag(c)}{c.name}</Link>)}</div>
          </div>
          <Promo title="Self-drive or with a driver" text="4x4s, safari vans and city cars from local companies." href="/car-hire" cta="Find a vehicle" />
        </div>
      ),
    },
    {
      id: "more", label: "More", href: "/experts",
      panel: (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["/itineraries", "Itineraries", "Day-by-day trip plans you can download as a PDF", Route],
            ["/itinerary-builder", "Itinerary builder", "Plan your own Kenya trip and download it as a PDF, free", Sparkles],
            ["/shop", "Safari shop", "Travel gear for your trip: order on WhatsApp or pay with M-Pesa", ShoppingBag],
            ["/experts", "Travel experts", "Local guides and specialists by county", Users],
            ["/partners", "Our partners", "Organisations we work with", Handshake],
            ["/for-businesses", "For businesses", "How listings and enquiries work", Compass],
            ["/pricing", "Pricing & featured plans", "Get featured on the homepage and county pages", Trophy],
            ["/blog", "Travel blog", "Safari tips, destination guides and news", Newspaper],
          ].map(([href, t, d, I]) => {
            const Icon = I as typeof Users;
            return (
              <Link key={href as string} href={href as string} className="flex gap-3 rounded-xl p-3 hover:bg-brand-mint">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e3f4f1] text-brand"><Icon className="size-5" /></span>
                <span><strong className="block text-sm">{t as string}</strong><span className="text-xs text-muted">{d as string}</span></span>
              </Link>
            );
          })}
        </div>
      ),
    },
  ];

  return (
    <nav className="hidden items-center gap-1 whitespace-nowrap text-[14px] font-semibold xl:flex xl:flex-1 xl:justify-between 2xl:gap-2" aria-label="Main navigation" onMouseLeave={leave}>
      {menus.map((m) => (
        <div key={m.id} onMouseEnter={() => enter(m.id)}>
          <button
            type="button"
            aria-expanded={open === m.id}
            onClick={() => setOpen(open === m.id ? null : m.id)}
            className={cn("group flex items-center gap-1 rounded-lg px-1.5 py-2 2xl:px-2 transition hover:text-accent", open === m.id && "text-accent")}
          >
            <MenuIcon icon={MENU_ICONS[m.id]} size={17} className={cn("shrink-0 text-brand transition", open === m.id && "text-accent")} />
            {m.label}
            <ChevronDown className={cn("size-3.5 shrink-0 transition", open === m.id && "rotate-180")} strokeWidth={2} aria-hidden />
          </button>
          {open === m.id && (
            <div className="absolute inset-x-0 top-full z-50 whitespace-normal rounded-b-2xl border-t border-line bg-white shadow-[0_24px_48px_-20px_#0b2a1c40]" onMouseEnter={() => enter(m.id)}>
              <div className="wrap py-6">
                {m.panel}
                <div className="mt-4 border-t border-line pt-3">
                  <Link href={m.href} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">View all {m.label.toLowerCase()} <ArrowRight className="size-4" /></Link>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
      <Link
        href="/top-100-companies"
        className={cn(
          "top100-btn group relative ml-1 flex shrink-0 items-center gap-1.5 overflow-hidden rounded-full bg-[linear-gradient(135deg,#ffd76a,#f4b400_45%,#e08a00)] py-2 pl-2.5 pr-3 text-[14px] font-extrabold text-[#3d2600] shadow-[0_6px_18px_-6px_#e0a100] ring-2 ring-[#ffe9a8] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-6px_#e0a100]",
          path.startsWith("/top-100-companies") && "ring-[#14231a]",
        )}
      >
        <span className="top100-ping pointer-events-none absolute inset-0 rounded-full" aria-hidden />
        <span className="top100-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] bg-white/50" aria-hidden />
        <MenuIcon icon={ChampionIcon} size={18} className="relative text-[#7a4a00] transition group-hover:rotate-[-12deg] group-hover:scale-110" />
        <span className="relative">Top 100</span>
        <span className="relative rounded-full bg-accent px-1.5 py-px text-xs font-extrabold uppercase tracking-wide text-white">Bid</span>
      </Link>
    </nav>
  );
}

function Promo({ title, text, href, cta }: { title: string; text: string; href: string; cta: string }) {
  return (
    <Link href={href} className="group relative isolate flex min-h-[180px] flex-col overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#0b7b6c,#0d9482)] p-5 text-white">
      <Compass className="absolute -right-6 -top-6 -z-10 size-32 text-white/10 transition duration-500 group-hover:rotate-45" />
      <strong className="text-lg leading-snug">{title}</strong>
      <span className="mt-1 text-xs text-white/85">{text}</span>
      <span className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand">{cta} <ArrowRight className="size-3.5" /></span>
    </Link>
  );
}
