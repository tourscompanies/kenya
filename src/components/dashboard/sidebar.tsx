"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Award, Globe,
  BarChart3, BedDouble, Building2, CalendarDays, CarFront, ChevronDown, ChevronsLeft, Gauge, Handshake, Heart, History, Inbox, LayoutGrid,
  FileText, LogOut, Mail, Map, MessageSquareQuote, Newspaper, Package, ShieldCheck, Star, Trophy, UserRound, Users, X, FileDown, Route, ShoppingBag, ShoppingCart, type LucideIcon } from "@/lib/icons";
import { Logo } from "@/components/site/logo";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  gauge: Gauge, building: Building2, package: Package, inbox: Inbox, calendar: CalendarDays, user: UserRound, shield: ShieldCheck,
  grid: LayoutGrid, bed: BedDouble, car: CarFront, trophy: Trophy, users: Users, partners: Handshake, map: Map, reviews: MessageSquareQuote,
  heart: Heart, award: Award, chart: BarChart3, history: History, mail: Mail, star: Star, page: FileText, news: Newspaper,
  download: FileDown, route: Route, shop: ShoppingBag, cart: ShoppingCart,
};

export type NavItem = { href: string; label: string; icon: string; badge?: number; exact?: boolean };
export type NavGroup = { label: string; items: NavItem[] };

/** The menu item for the current page (longest match wins), used for the page title in the top bar. */
export function currentItem(groups: NavGroup[], path: string) {
  // Plain links beat filtered ones (?status=…), then the longest address wins.
  const items = groups.flatMap((g) => g.items).filter((it) => isActive(path, { ...it, exact: false }));
  const score = (it: NavItem) => (it.href.includes("?") ? 0 : 1000) + it.href.split("?")[0].length;
  return items.sort((x, y) => score(y) - score(x))[0] ?? null;
}

function isActive(path: string, it: NavItem) {
  const base = it.href.split("?")[0];
  return it.exact ? path === base : path === base || path.startsWith(base + "/");
}

export function Sidebar({ groups, open, onClose }: { groups: NavGroup[]; open: boolean; onClose: () => void }) {
  const path = usePathname();
  const router = useRouter();
  // Prefetch only when the pointer is on a link (intent), never every link in view: that flooded the server.
  const warm = (href: string) => { try { router.prefetch(href); } catch {} };
  const [mini, setMini] = useState(false);
  // Long menus start folded: a group opens when it holds the current page or something waiting (a badge).
  const [closed, setClosed] = useState<Record<string, boolean>>(() =>
    groups.length > 4 ? Object.fromEntries(groups.slice(1).filter((g) => !g.items.some((it) => !!it.badge)).map((g) => [g.label, true])) : {},
  );
  useEffect(() => {
    try {
      setMini(localStorage.getItem("tck.sidebar.mini") === "1");
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--sb-w", mini ? "84px" : "256px");
  }, [mini]);

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[264px] -translate-x-full flex-col bg-[#fcfbf9] shadow-[0_24px_60px_-30px_#3b2a1a55] transition-[transform,width] lg:inset-y-4 lg:left-4 lg:w-[256px] lg:translate-x-0 lg:rounded-[26px] lg:ring-1 lg:ring-[#efebe4]",
          open && "translate-x-0",
          mini && "lg:w-[84px]",
        )}
        aria-label="Dashboard navigation"
      >
        <div className="flex h-[76px] shrink-0 items-center justify-between px-5">
          {mini ? <span className="hidden lg:block" /> : <Logo size="sm" />}
          <button
            className="hidden size-8 place-items-center rounded-lg text-[#8b8f8a] ring-1 ring-[#e9e5dd] hover:bg-white hover:text-[#0d9482] lg:grid"
            onClick={() => {
              const m = !mini;
              setMini(m);
              try {
                localStorage.setItem("tck.sidebar.mini", m ? "1" : "0");
              } catch {}
            }}
            aria-label={mini ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronsLeft className={cn("size-5 transition", mini && "rotate-180")} />
          </button>
          <button className="grid size-8 place-items-center rounded-full lg:hidden" onClick={onClose} aria-label="Close menu"><X className="size-5" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
          {groups.map((g) => {
            const isClosed = closed[g.label] && !g.items.some((it) => isActive(path, it));
            return (
              <div key={g.label} className="mt-3">
                {!mini && (
                  <button
                    onClick={() => setClosed((c) => ({ ...c, [g.label]: !c[g.label] }))}
                    className="flex w-full items-center justify-between px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a7aaa4] hover:text-[#0d9482]"
                    aria-expanded={!isClosed}
                  >
                    {g.label}
                    <ChevronDown className={cn("size-3.5 transition", isClosed && "-rotate-90")} />
                  </button>
                )}
                {!isClosed &&
                  g.items.map((it) => {
                    const Icon = icons[it.icon] ?? Gauge;
                    const active = isActive(path, it);
                    return (
                      <Link
                        key={it.href + it.label}
                        href={it.href}
                        prefetch={false}
                        onMouseEnter={() => warm(it.href)}
                        onFocus={() => warm(it.href)}
                        onTouchStart={() => warm(it.href)}
                        onClick={onClose}
                        title={mini ? it.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative my-0.5 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-[#4a524d] transition hover:bg-[#f4f1ec] hover:text-[#0d9482]",
                          active && "bg-[#fdeee6] font-semibold text-[#EF4300] ring-1 ring-[#fbdccb] hover:bg-[#fdeee6] hover:text-[#EF4300]",
                          mini && "lg:justify-center",
                        )}
                      >
                        <Icon strokeWidth={1.8} className={cn("size-[19px] shrink-0", active ? "text-[#EF4300]" : "text-[#7d837f] group-hover:text-[#0d9482]")} />
                        <span className={cn("flex-1 truncate", mini && "lg:hidden")}>{it.label}</span>
                        {!!it.badge && <span className={cn("rounded-full px-2 text-xs font-bold", active ? "bg-[#EF4300] text-white" : "bg-[#e3f4f1] text-[#0b6e61]", mini && "lg:absolute lg:right-2 lg:top-1 lg:px-1.5")}>{it.badge}</span>}
                      </Link>
                    );
                  })}
              </div>
            );
          })}
        </nav>
        {/* Brand card, like the reference: website link and sign out always one tap away. */}
        <div className={cn("shrink-0 p-3", mini && "lg:hidden")}>
          <div className="relative overflow-hidden rounded-[20px] bg-[linear-gradient(140deg,#EF4300_0%,#d9814a_38%,#5aa58a_72%,#0D9482_100%)] p-4 text-white shadow-[0_14px_30px_-16px_#0d948299]">
            <span className="pointer-events-none absolute -right-6 -top-8 size-24 rounded-full bg-white/15" />
            <span className="pointer-events-none absolute -bottom-10 -left-4 size-24 rounded-full bg-white/10" />
            <p className="relative text-sm font-bold">Tour Companies in Kenya</p>
            <p className="relative mt-0.5 text-xs text-white/85">See the site the way travellers do.</p>
            <div className="relative mt-3 grid grid-cols-2 gap-2">
              <Link prefetch={false} href="/" target="_blank" className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-white text-xs font-bold text-[#0b6e61] hover:bg-[#f3fbf9]"><Globe className="size-3.5" />Website</Link>
              <form action="/auth/signout" method="post">
                <button className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white ring-1 ring-white/60 hover:bg-white/15"><LogOut className="size-3.5" />Sign out</button>
              </form>
            </div>
          </div>
        </div>
        {mini && (
          <Link prefetch={false} href="/" target="_blank" title="View website" className="mx-auto mb-4 hidden size-11 place-items-center rounded-xl bg-[#fdeee6] text-[#EF4300] lg:grid"><Globe className="size-5" /></Link>
        )}
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={onClose} />}
    </>
  );
}
