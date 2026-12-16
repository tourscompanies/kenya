"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, BedDouble, BookOpen, Building2, CarFront, ChevronRight, Compass, MapPin, Menu, Search, Trophy, UserRound, Users, X, Route, Sparkles, ShoppingBag, Ticket, Mountain } from "@/lib/icons";
import { useSignedIn } from "./header-account";
import { Logo } from "./logo";
import { categoryHref, cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/site/language-switcher";

type Props = {
  links?: { href: string; label: string }[];
  categories?: { slug: string; name: string }[];
  counties?: { slug: string; name: string }[];
};

const MAIN = [
  { href: "/companies", label: "Tour companies", icon: Building2 },
  { href: "/packages", label: "Packages & tours", icon: Compass },
  { href: "/group-safaris", label: "Group joining safaris", icon: Ticket },
  { href: "/hikes", label: "Group hikes", icon: Mountain },
  { href: "/itineraries", label: "Itineraries (PDF)", icon: Route },
  { href: "/itinerary-builder", label: "Itinerary builder", icon: Sparkles },
  { href: "/shop", label: "Safari shop", icon: ShoppingBag },
  { href: "/hotels", label: "Hotels & lodges", icon: BedDouble },
  { href: "/car-hire", label: "Car hire", icon: CarFront },
  { href: "/counties", label: "Destinations", icon: MapPin },
  { href: "/experts", label: "Travel experts", icon: Users },
  { href: "/blog", label: "Travel guides", icon: BookOpen },
];

/** Phone and tablet menu: a full-height panel with search, big tap rows, categories and counties. */
export function MobileNav({ categories = [], counties = [] }: Props) {
  const [open, setOpen] = useState(false);
  const signedIn = useSignedIn();
  const path = usePathname();
  const router = useRouter();

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <button type="button" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-bold text-brand transition hover:bg-brand-mint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:gap-1.5 sm:px-3 sm:text-sm xl:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu className="size-5 shrink-0 sm:size-6" aria-hidden="true" />
        <span>Menu</span>
      </button>

      {open && <div className={cn("fixed inset-0 z-[60] xl:hidden", open ? "pointer-events-auto visible" : "pointer-events-none invisible delay-300")} aria-hidden={!open}>
        <div className={cn("absolute inset-0 bg-[#04302a]/50 backdrop-blur-[2px] transition-opacity duration-300", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <nav
          aria-label="Main menu"
          className={cn(
            "absolute inset-y-0 left-0 flex w-[min(92vw,400px)] flex-col bg-white shadow-[20px_0_40px_-20px_#0006] transition-transform duration-300 ease-out",
            open ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-line px-4">
            <Logo size="sm" />
            <LanguageSwitcher variant="full" className="ml-auto mr-1" />
            <button className="grid size-11 place-items-center rounded-xl text-ink hover:bg-paper" aria-label="Close menu" onClick={() => setOpen(false)}>
              <X className="size-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
                router.push(q ? `/companies?q=${encodeURIComponent(q)}` : "/companies");
              }}
            >
              <label className="flex h-12 items-center gap-2.5 rounded-xl bg-paper px-3.5 ring-1 ring-line focus-within:bg-white focus-within:ring-brand">
                <Search className="size-5 text-muted" />
                <input name="q" placeholder="Search companies, tours, hotels…" aria-label="Search" className="w-full bg-transparent outline-none placeholder:text-[#9aa79e]" />
              </label>
            </form>

            <Link href="/top-100-companies" className="mt-4 flex items-center gap-3 rounded-2xl bg-[linear-gradient(135deg,#ffd76a,#f4b400_50%,#e08a00)] px-4 py-3 text-[#3d2600]">
              <Trophy className="size-6" />
              <span className="flex-1"><strong className="block leading-tight">Top 100 companies</strong><small className="text-xs text-[#5c3d00]">See who ranks first in Kenya</small></span>
              <ChevronRight className="size-5" />
            </Link>

            <ul className="mt-3 divide-y divide-line">
              {MAIN.map((m) => (
                <li key={m.href}>
                  <Link href={m.href} aria-current={path.startsWith(m.href) ? "page" : undefined} className={cn("flex min-h-[52px] items-center gap-3 rounded-xl px-2 font-semibold", path.startsWith(m.href) ? "text-brand" : "text-ink")}>
                    <span className="grid size-9 place-items-center rounded-xl bg-brand-mint text-brand"><m.icon className="size-[18px]" /></span>
                    <span className="flex-1">{m.label}</span>
                    <ChevronRight className="size-5 text-[#a3afa6]" />
                  </Link>
                </li>
              ))}
            </ul>

            {categories.length > 0 && (
              <>
                <p className="mb-2 mt-5 text-xs font-extrabold uppercase tracking-[0.14em] text-muted">Browse by category</p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <Link key={c.slug} href={categoryHref(c.slug)} className="rounded-full border border-line bg-white px-3.5 py-2 text-[14px] font-semibold text-ink hover:border-brand hover:text-brand">{c.name}</Link>
                  ))}
                </div>
              </>
            )}

            {counties.length > 0 && (
              <>
                <p className="mb-2 mt-5 text-xs font-extrabold uppercase tracking-[0.14em] text-muted">Popular counties</p>
                <div className="flex flex-wrap gap-2">
                  {counties.slice(0, 8).map((c) => (
                    <Link key={c.slug} href={`/counties/${c.slug}`} className="inline-flex items-center gap-1 rounded-full bg-paper px-3.5 py-2 text-[14px] font-semibold text-ink ring-1 ring-line hover:text-brand">
                      <MapPin className="size-3.5 text-accent" /> {c.name}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="pb-safe grid shrink-0 gap-2 border-t border-line bg-white px-4 pt-3">
            {signedIn ? (
              <Link href="/dashboard" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand font-bold text-white">My dashboard <ArrowRight className="size-4" /></Link>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" className="flex h-12 items-center justify-center gap-2 rounded-xl border border-line font-bold text-ink"><UserRound className="size-4" /> Sign in</Link>
                <Link href="/get-listed" className="flex h-12 items-center justify-center gap-1.5 rounded-xl bg-accent px-2 text-sm font-bold text-white">Get listed</Link>
              </div>
            )}
          </div>
        </nav>
      </div>}
    </>
  );
}
