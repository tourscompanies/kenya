"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BedDouble, Building2, CalendarDays, CarFront, Gauge, Handshake, Inbox, LayoutGrid, Map, Menu, MessageSquareQuote, Package, ShieldCheck, Trophy, UserRound, Users, X, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = { gauge: Gauge, building: Building2, package: Package, inbox: Inbox, calendar: CalendarDays, user: UserRound, shield: ShieldCheck, grid: LayoutGrid, bed: BedDouble, car: CarFront, trophy: Trophy, users: Users, partners: Handshake, map: Map, reviews: MessageSquareQuote };
export type NavItem = { href: string; label: string; icon: string; badge?: number; exact?: boolean };

export function Sidebar({ items, section }: { items: NavItem[]; section: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav className="space-y-1 px-3" aria-label={section}>
      <p className="px-3 pb-2 pt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-[#a1acb8]">{section}</p>
      {items.map((it) => {
        const Icon = icons[it.icon] ?? Gauge;
        const active = it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");
        return (
          <Link
            key={it.href}
            href={it.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#566a7f] transition hover:bg-[#f2f4f2]",
              active && "bg-brand-mint font-bold text-brand shadow-[inset_3px_0_0_#118743]",
            )}
          >
            <Icon className="size-5" />
            <span className="flex-1">{it.label}</span>
            {!!it.badge && <span className="rounded-full bg-accent px-2 text-[11px] font-bold text-white">{it.badge}</span>}
          </Link>
        );
      })}
      <Link href="/" className="mt-4 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-[#8592a3] hover:bg-[#f2f4f2]">← View website</Link>
    </nav>
  );
  return (
    <>
      <button className="fixed left-4 top-4 z-50 grid size-10 place-items-center rounded-lg bg-white shadow lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      <aside className={cn("fixed inset-y-0 left-0 z-40 w-[260px] -translate-x-full bg-white shadow-[0_0_25px_#22303e14] transition-transform lg:translate-x-0", open && "translate-x-0")}>
        <div className="flex h-[70px] items-center px-6"><Logo size="sm" /></div>
        {nav}
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}
