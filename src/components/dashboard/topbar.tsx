"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Bell, ChevronDown, ChevronRight, LayoutDashboard, LogOut, Menu, Search, UserRound } from "@/lib/icons";
import { getMyNotifications, markNotificationsRead, type NotificationRow } from "@/app/actions/notifications";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/site/logo";
import { currentItem, type NavGroup } from "./sidebar";

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

const words: Record<string, string> = { admin: "Admin", dashboard: "Dashboard", company: "Company", customer: "Customer", new: "New", "top-100": "Top 100" };
export function Breadcrumbs() {
  const path = usePathname();
  const parts = path.split("/").filter(Boolean);
  const crumbs = parts.map((p, i) => ({ href: "/" + parts.slice(0, i + 1).join("/"), label: words[p] ?? (/^[0-9a-f-]{20,}$/.test(p) ? "Details" : p.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase())) }));
  if (crumbs.length < 2) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-[#7d837f]">
      {crumbs.map((c, i) => (
        <span key={c.href} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="size-3" />}
          {i === crumbs.length - 1 ? <span className="font-semibold text-[#1d2420]">{c.label}</span> : <Link prefetch={false} href={c.href} className="hover:text-[#0d9482]">{c.label}</Link>}
        </span>
      ))}
    </nav>
  );
}

export function NotificationsBell() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const [, start] = useTransition();
  const load = () => start(async () => {
    const r = await getMyNotifications();
    setItems(r.items);
    setUnread(r.unread);
  });
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  });
  return (
    <Dropdown.Root modal={false} onOpenChange={(o) => o && load()}>
      <Dropdown.Trigger className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white shadow-[0_6px_18px_-12px_#3b2a1a66] ring-1 ring-[#efebe4] transition hover:ring-[#0d9482]/40" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
        <Bell className="size-5 text-[#3c4440]" />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-[18px] place-items-center rounded-full bg-accent px-1 text-xs font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={8} className="z-50 w-[340px] overflow-hidden rounded-xl border border-line bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-extrabold">Notifications</p>
            {unread > 0 && (
              <button className="text-xs font-bold text-brand hover:underline" onClick={() => start(async () => { await markNotificationsRead(); load(); })}>Mark all as read</button>
            )}
          </div>
          <div className="max-h-[380px] overflow-auto">
            {items.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">You’re all caught up.</p>
            ) : (
              items.map((n) => (
                <Dropdown.Item key={n.id} asChild>
                  <Link prefetch={false} href={n.link ?? "#"} onClick={() => !n.read_at && start(async () => { await markNotificationsRead(n.id); load(); })} className={cn("block border-b border-line px-4 py-3 text-sm outline-none last:border-0 hover:bg-[#f7f8f5] focus:bg-[#f7f8f5]", !n.read_at && "bg-brand-mint/40")}>
                    <p className="font-bold">{n.title}</p>
                    {n.body && <p className="text-xs text-muted">{n.body}</p>}
                    <p className="mt-0.5 text-xs text-[#a1acb8]">{ago(n.created_at)}</p>
                  </Link>
                </Dropdown.Item>
              ))
            )}
          </div>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

export function Topbar({ groups, name, email, roleLabel, dashboards, searchAction, onMenu }: {
  groups: NavGroup[]; name: string; email: string; roleLabel: string; dashboards: { href: string; label: string }[]; searchAction?: string; onMenu: () => void;
}) {
  const router = useRouter();
  const path = usePathname();
  const title = currentItem(groups, path)?.label ?? "Dashboard";
  const today = new Date().toLocaleDateString("en-KE", { day: "2-digit", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });
  return (
    <header data-admin-topbar className="sticky top-0 z-20 bg-[#f4efe8]/75 backdrop-blur-md lg:bg-transparent lg:backdrop-blur-none">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center gap-3 px-4 md:px-6 lg:h-[92px] lg:pl-0 lg:pr-6">
        <button className="grid size-11 shrink-0 place-items-center rounded-full bg-white ring-1 ring-[#efebe4] lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu className="size-5" /></button>
        <Logo size="header" className="lg:hidden" />
        <div className="hidden min-w-0 shrink-0 lg:block lg:w-[230px] xl:w-[280px]">
          <p className="truncate text-[22px] font-bold leading-tight tracking-[-0.01em] text-[#1d2420]">{title}</p>
          <p className="text-sm text-[#7d837f]">{today}</p>
        </div>
        {searchAction ? (
          <form
            className="flex min-w-0 flex-1 items-center"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q");
              router.push(`${searchAction}?q=${encodeURIComponent(String(q ?? ""))}`);
            }}
          >
            <label className="hidden h-12 w-full max-w-[420px] min-w-0 items-center gap-2.5 rounded-full bg-white px-5 shadow-[0_6px_18px_-12px_#3b2a1a66] ring-1 ring-[#efebe4] transition focus-within:ring-[#0d9482]/50 sm:flex">
              <Search className="size-[18px] text-[#3c4440]" />
              <input name="q" placeholder="Search companies, listings, people…" aria-label="Search" className="min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-[#9a9e99]" />
            </label>
          </form>
        ) : (
          <span className="flex-1" />
        )}
        <span className="flex-1 sm:hidden" />
        {searchAction && <Link prefetch={false} href={searchAction} aria-label="Search" className="grid size-11 shrink-0 place-items-center rounded-full bg-white ring-1 ring-[#efebe4] sm:hidden"><Search className="size-5 text-[#3c4440]" /></Link>}
        <NotificationsBell />
        <AccountMenu name={name} email={email} roleLabel={roleLabel} dashboards={dashboards} />
      </div>
    </header>
  );
}

export function AccountMenu({ name, email, roleLabel, dashboards }: { name: string; email: string; roleLabel: string; dashboards: { href: string; label: string }[] }) {
  const initials = (name || email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger className="flex shrink-0 items-center gap-2.5 rounded-full bg-white p-1 shadow-[0_6px_18px_-12px_#3b2a1a66] ring-1 ring-[#efebe4] transition hover:ring-[#0d9482]/40 md:pr-4" aria-label="Account menu">
        <span className="relative grid size-10 place-items-center rounded-full bg-[linear-gradient(135deg,#0D9482,#0b7b6c)] text-sm font-bold text-white">
          {initials}
          <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-white bg-[#EF4300]" />
        </span>
        <span className="hidden min-w-0 max-w-[160px] text-left md:block">
          <span className="block truncate text-sm font-semibold text-[#1d2420]">{name || "Account"}</span>
          <span className="block truncate text-[11px] text-[#7d837f]">{roleLabel}</span>
        </span>
        <ChevronDown className="hidden size-4 text-[#7d837f] md:block" />
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={8} className="z-50 w-64 rounded-xl border border-line bg-white p-2 shadow-xl">
          <div className="flex items-center gap-3 px-2 py-2.5">
            <span className="grid size-10 place-items-center rounded-full bg-brand text-sm font-bold text-white">{initials}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{name || "Account"}</span>
              <span className="block truncate text-xs text-muted">{roleLabel}</span>
            </span>
          </div>
          <Dropdown.Separator className="my-1 h-px bg-line" />
          {dashboards.length > 1 && (
            <>
              <Dropdown.Label className="px-2 pb-1 pt-1.5 text-xs font-bold uppercase tracking-wider text-[#a1acb8]">Switch dashboard</Dropdown.Label>
              {dashboards.map((d) => (
                <Dropdown.Item key={d.href} asChild>
                  <Link prefetch={false} href={d.href} className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm outline-none hover:bg-[#f2f4f2] focus:bg-[#f2f4f2]"><LayoutDashboard className="size-4 text-muted" /> {d.label}</Link>
                </Dropdown.Item>
              ))}
              <Dropdown.Separator className="my-1 h-px bg-line" />
            </>
          )}
          <Dropdown.Item asChild>
            <Link prefetch={false} href={dashboards.some((d) => d.href === "/dashboard/company") && roleLabel.startsWith("Company") ? "/dashboard/company/account" : "/dashboard/customer/account"} className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm outline-none hover:bg-[#f2f4f2] focus:bg-[#f2f4f2]"><UserRound className="size-4 text-muted" /> My account</Link>
          </Dropdown.Item>
          <form action="/auth/signout" method="post">
            <button className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-accent hover:bg-accent-soft"><LogOut className="size-4" /> Sign out</button>
          </form>
          <p className="px-2 pt-1 text-xs text-muted">{email}</p>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
