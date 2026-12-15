"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Award, Globe,
  BarChart3, BedDouble, Building2, CalendarDays, CarFront, ChevronDown, ChevronsLeft, Gauge, Handshake, Heart, History, Inbox, LayoutGrid,
  FileText, Mail, Map, MessageSquareQuote, Newspaper, Package, ShieldCheck, Star, Trophy, UserRound, Users, X, FileDown, Route, ShoppingBag, ShoppingCart, type LucideIcon } from "@/lib/icons";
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

function isActive(path: string, it: NavItem) {
  const base = it.href.split("?")[0];
  return it.exact ? path === base : path === base || path.startsWith(base + "/");
}

export function Sidebar({ groups, open, onClose }: { groups: NavGroup[]; open: boolean; onClose: () => void }) {
  const path = usePathname();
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
    document.documentElement.style.setProperty("--sb-w", mini ? "84px" : "264px");
  }, [mini]);

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[264px] -translate-x-full flex-col border-r border-[#e7ece5] bg-white transition-[transform,width] lg:translate-x-0",
          open && "translate-x-0",
          mini && "lg:w-[84px]",
        )}
        aria-label="Dashboard navigation"
      >
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#eef2ec] px-5">
          {mini ? <span className="hidden lg:block" /> : <Logo size="sm" />}
          <button
            className="hidden size-8 place-items-center rounded-full text-muted hover:bg-[#f2f4f2] lg:grid"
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
        <nav className="flex-1 overflow-y-auto px-3 pb-6">
          {groups.map((g) => {
            const isClosed = closed[g.label] && !g.items.some((it) => isActive(path, it));
            return (
              <div key={g.label} className="mt-3">
                {!mini && (
                  <button
                    onClick={() => setClosed((c) => ({ ...c, [g.label]: !c[g.label] }))}
                    className="flex w-full items-center justify-between px-3 pb-1.5 pt-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#9aa79e] hover:text-[#0d9482]"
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
                        onClick={onClose}
                        title={mini ? it.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group relative my-0.5 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-[#4f5f55] transition hover:bg-[#f1f6f0] hover:text-[#0d9482]",
                          active && "bg-[#e3f4f1] font-bold text-[#0b6e61] hover:text-[#0b6e61]",
                          mini && "lg:justify-center",
                        )}
                      >
                        <Icon className={cn("size-[18px] shrink-0", active ? "text-[#0d9482]" : "text-[#8a978e] group-hover:text-[#0d9482]")} />
                        <span className={cn("flex-1 truncate", mini && "lg:hidden")}>{it.label}</span>
                        {!!it.badge && <span className={cn("rounded-full px-2 text-xs font-bold", active ? "bg-[#0d9482] text-white" : "bg-[#fde3d6] text-[#c23700]", mini && "lg:absolute lg:right-2 lg:top-1 lg:px-1.5")}>{it.badge}</span>}
                      </Link>
                    );
                  })}
              </div>
            );
          })}
          <Link href="/" className={cn("mt-6 flex items-center gap-3 rounded-2xl bg-[linear-gradient(135deg,#fdeee6,#fff7f0)] px-3 py-3 text-sm font-bold text-[#EF4300] ring-1 ring-[#fbd1bd] transition hover:ring-[#EF4300]", mini && "lg:justify-center")}>
            <Globe className="size-[18px] shrink-0" /><span className={cn(mini && "lg:hidden")}>View website</span>
          </Link>
        </nav>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={onClose} />}
    </>
  );
}
