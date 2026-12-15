"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BedDouble, Building2, CarFront, Compass, Heart, Home, MapPin, Route, Search, Sparkles, Trophy, UserRound, X, type LucideIcon } from "@/lib/icons";
import { useSignedIn } from "./header-account";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean };

const QUICK: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/companies", label: "Tour companies", icon: Building2 },
  { href: "/packages", label: "Safari packages", icon: Compass },
  { href: "/hotels", label: "Hotels & lodges", icon: BedDouble },
  { href: "/car-hire", label: "Car hire", icon: CarFront },
  { href: "/counties", label: "Destinations", icon: MapPin },
  { href: "/top-100-companies", label: "Top 100", icon: Trophy },
  { href: "/itineraries", label: "Itineraries", icon: Route },
  { href: "/itinerary-builder", label: "Trip builder", icon: Sparkles },
];

/**
 * Phone-only bottom bar: a floating, frosted pill with Home, Companies, a raised Search button, Saved and Account.
 * Each tab has an icon and a label; the active tab sits in a soft teal pill.
 * It steps aside on pages with their own enquiry bar.
 */
export function BottomNav() {
  const path = usePathname();
  const router = useRouter();
  const signedIn = useSignedIn();
  const [search, setSearch] = useState(false);
  const [ctaPage, setCtaPage] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // Pages with their own sticky bar (a hotel, package or company) keep that bar instead
  useEffect(() => {
    setSearch(false);
    const t = setTimeout(() => setCtaPage(!!document.querySelector("[data-bottom-cta]")), 50);
    return () => clearTimeout(t);
  }, [path]);

  useEffect(() => {
    if (!search) return;
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSearch(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [search]);

  if (ctaPage) return null;

  const account = signedIn ? "/dashboard" : "/login";
  const saved = signedIn ? "/dashboard/customer/saved" : `/login?next=${encodeURIComponent("/dashboard/customer/saved")}`;
  const left: Item[] = [
    { href: "/", label: "Home", icon: Home, match: (p) => p === "/" },
    { href: "/companies", label: "Companies", icon: Building2, match: (p) => p.startsWith("/companies") || p.endsWith("-in-kenya") },
  ];
  const right: Item[] = [
    { href: saved, label: "Saved", icon: Heart, match: (p) => p.startsWith("/dashboard/customer/saved") },
    { href: account, label: signedIn ? "Account" : "Sign in", icon: UserRound, match: (p) => p === "/login" || p === "/signup" },
  ];

  return (
    <>
      {/* Search sheet opened by the middle button */}
      {search && <div className={cn("fixed inset-0 z-[55] lg:hidden", search ? "visible" : "invisible delay-200")} aria-hidden={!search}>
        <div className={cn("absolute inset-0 bg-[#04302a]/45 backdrop-blur-[2px] transition-opacity duration-200", search ? "opacity-100" : "opacity-0")} onClick={() => setSearch(false)} />
        <div role="dialog" aria-label="Search" className={cn("pb-safe absolute inset-x-0 bottom-0 rounded-t-[28px] bg-white px-4 pt-4 shadow-[0_-20px_50px_-20px_#0007] transition-transform duration-300 ease-out", search ? "translate-y-0" : "translate-y-full")}>
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" aria-hidden />
          <div className="flex items-center justify-between">
            <p className="text-lg font-bold">Where to next?</p>
            <button type="button" onClick={() => setSearch(false)} aria-label="Close search" className="grid size-10 place-items-center rounded-full hover:bg-paper"><X className="size-5" /></button>
          </div>
          <form
            role="search"
            className="mt-3"
            onSubmit={(e) => {
              e.preventDefault();
              const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
              setSearch(false);
              router.push(q ? `/companies?q=${encodeURIComponent(q)}` : "/companies");
            }}
          >
            <label className="flex h-13 items-center gap-2.5 rounded-2xl bg-paper px-4 ring-1 ring-line focus-within:bg-white focus-within:ring-2 focus-within:ring-brand">
              <Search className="size-5 text-muted" />
              <input ref={input} name="q" enterKeyHint="search" placeholder="Maasai Mara, Diani, a company…" aria-label="Search" className="h-13 w-full bg-transparent text-[16px] outline-none placeholder:text-[#9aa79e]" />
            </label>
          </form>
          <div className="mt-4 grid grid-cols-4 gap-2 pb-5">
            {QUICK.map((q) => (
              <Link key={q.href} href={q.href} onClick={() => setSearch(false)} className="flex flex-col items-center gap-1.5 rounded-2xl bg-paper px-1 py-3 text-center text-[12.5px] font-semibold leading-tight text-ink ring-1 ring-line active:scale-[0.97]">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-mint text-brand"><q.icon className="size-5" /></span>
                {q.label}
              </Link>
            ))}
          </div>
        </div>
      </div>}

      <nav aria-label="Quick menu" className="pointer-events-none fixed inset-x-0 bottom-0 z-[35] px-3 pb-[max(10px,env(safe-area-inset-bottom))] lg:hidden">
        <div className="pointer-events-auto relative mx-auto max-w-[440px] rounded-[28px] bg-white/90 shadow-[0_20px_44px_-18px_#064a4280,0_2px_10px_#064a4212] ring-1 ring-brand-100/90 backdrop-blur-xl">
          <div className="grid h-[66px] grid-cols-5 items-stretch px-1.5">
            {left.map((it) => <Tab key={it.label} item={it} active={!search && it.match(path)} />)}
            <span className="flex items-end justify-center pb-2 text-[11px] font-bold text-brand-800" aria-hidden>{search ? "Close" : "Search"}</span>
            {right.map((it) => <Tab key={it.label} item={it} active={!search && it.match(path)} />)}
          </div>
          <button
            type="button"
            onClick={() => setSearch((s) => !s)}
            aria-label={search ? "Close search" : "Search"}
            aria-expanded={search}
            className="absolute left-1/2 top-0 grid size-[58px] -translate-x-1/2 -translate-y-[38%] place-items-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#3bae9d,#0d9482_45%,#086157)] text-white shadow-[0_12px_24px_-10px_#086157,inset_0_1px_0_#ffffff40] ring-[5px] ring-white transition active:scale-95"
          >
            {search ? <X className="size-6" /> : <Search className="size-6" />}
            {!search && <span aria-hidden className="absolute right-1 top-1 size-3 rounded-full bg-accent-500 ring-2 ring-white" />}
          </button>
        </div>
      </nav>
    </>
  );
}

function Tab({ item, active }: { item: Item; active: boolean }) {
  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} className="group flex flex-col items-center justify-center gap-0.5 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
      <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-colors duration-200", active ? "bg-brand-50 text-brand-700" : "text-[#8b9691] group-active:bg-sand")}>
        <item.icon className={cn("size-[22px] transition-transform duration-200", active && "scale-105")} />
      </span>
      <span className={cn("max-w-full truncate px-0.5 text-[11px] leading-tight", active ? "font-extrabold text-brand-800" : "font-semibold text-[#6b7772]")}>{item.label}</span>
    </Link>
  );
}
