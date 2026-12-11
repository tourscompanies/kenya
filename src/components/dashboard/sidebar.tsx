"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Award,
  BarChart3, BedDouble, Building2, CalendarDays, CarFront, ChevronDown, ChevronsLeft, Gauge, Handshake, Heart, History, Inbox, LayoutGrid,
  FileText, Mail, Map, MessageSquareQuote, Newspaper, Package, ShieldCheck, Star, Trophy, UserRound, Users, X, type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/site/logo";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  gauge: Gauge, building: Building2, package: Package, inbox: Inbox, calendar: CalendarDays, user: UserRound, shield: ShieldCheck,
  grid: LayoutGrid, bed: BedDouble, car: CarFront, trophy: Trophy, users: Users, partners: Handshake, map: Map, reviews: MessageSquareQuote,
  heart: Heart, award: Award, chart: BarChart3, history: History, mail: Mail, star: Star, page: FileText, news: Newspaper,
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
  const [closed, setClosed] = useState<Record<string, boolean>>({});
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
          "fixed inset-y-0 left-0 z-40 flex w-[264px] -translate-x-full flex-col bg-white shadow-[0_0_25px_#22303e14] transition-[transform,width] lg:translate-x-0",
          open && "translate-x-0",
          mini && "lg:w-[84px]",
        )}
        aria-label="Dashboard navigation"
      >
        <div className="flex h-[70px] shrink-0 items-center justify-between px-5">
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
                    className="flex w-full items-center justify-between px-3 pb-1.5 pt-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#a1acb8] hover:text-accent"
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
                          "group relative my-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14.5px] font-medium text-[#566a7f] transition hover:bg-accent-soft hover:text-accent",
                          active && "bg-brand-mint font-bold text-brand shadow-[inset_3px_0_0_#118743] hover:bg-brand-mint hover:text-brand",
                          mini && "lg:justify-center",
                        )}
                      >
                        <Icon className="size-5 shrink-0" />
                        <span className={cn("flex-1 truncate", mini && "lg:hidden")}>{it.label}</span>
                        {!!it.badge && <span className={cn("rounded-full bg-accent px-2 text-[11px] font-bold text-white", mini && "lg:absolute lg:right-2 lg:top-1 lg:px-1.5")}>{it.badge}</span>}
                      </Link>
                    );
                  })}
              </div>
            );
          })}
          <Link href="/" className={cn("mt-6 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#8592a3] hover:bg-[#f2f4f2]", mini && "lg:justify-center")}>
            <span>←</span><span className={cn(mini && "lg:hidden")}>View website</span>
          </Link>
        </nav>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={onClose} />}
    </>
  );
}
