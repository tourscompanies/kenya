"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Bell, ChevronRight, LayoutDashboard, LogOut, Menu, Search, UserRound } from "@/lib/icons";
import { getMyNotifications, markNotificationsRead, type NotificationRow } from "@/app/actions/notifications";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/site/logo";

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
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-muted">
      {crumbs.map((c, i) => (
        <span key={c.href} className="flex items-center gap-1">
          {i > 0 && <ChevronRight className="size-3" />}
          {i === crumbs.length - 1 ? <span className="font-semibold text-ink">{c.label}</span> : <Link href={c.href} className="hover:text-accent">{c.label}</Link>}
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
      <Dropdown.Trigger className="relative grid size-10 place-items-center rounded-full hover:bg-[#f2f4f2]" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
        <Bell className="size-5 text-[#566a7f]" />
        {unread > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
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
                  <Link href={n.link ?? "#"} onClick={() => !n.read_at && start(async () => { await markNotificationsRead(n.id); load(); })} className={cn("block border-b border-line px-4 py-3 text-sm outline-none last:border-0 hover:bg-[#f7f8f5] focus:bg-[#f7f8f5]", !n.read_at && "bg-brand-mint/40")}>
                    <p className="font-bold">{n.title}</p>
                    {n.body && <p className="text-xs text-muted">{n.body}</p>}
                    <p className="mt-0.5 text-[11px] text-[#a1acb8]">{ago(n.created_at)}</p>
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

export function Topbar({ name, email, roleLabel, dashboards, searchAction, onMenu }: {
  name: string; email: string; roleLabel: string; dashboards: { href: string; label: string }[]; searchAction?: string; onMenu: () => void;
}) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-20 border-b border-[#e7ece5] bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1500px] items-center gap-3 px-4 md:px-7">
        <button className="grid size-10 place-items-center rounded-lg hover:bg-[#f2f4f2] lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu className="size-5" /></button>
        <Logo size="header" className="lg:hidden" />
        {searchAction ? (
          <form
            className="hidden min-w-0 flex-1 items-center gap-2 sm:flex"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q");
              router.push(`${searchAction}?q=${encodeURIComponent(String(q ?? ""))}`);
            }}
          >
            <label className="flex h-11 w-full max-w-md items-center gap-2.5 rounded-xl bg-[#f3f5f1] px-3.5 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-[#0d9482]/40">
              <Search className="size-[18px] text-[#8a978e]" />
              <input name="q" placeholder="Search companies, listings, people…" aria-label="Search" className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa79e]" />
              <kbd className="hidden rounded-md bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#9aa79e] ring-1 ring-[#e7ece5] md:block">Enter</kbd>
            </label>
          </form>
        ) : (
          <span className="flex-1" />
        )}
        <span className="flex-1 sm:hidden" />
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
      <Dropdown.Trigger className="flex items-center gap-2.5 rounded-full p-1 hover:bg-[#f2f4f2]" aria-label="Account menu">
        <span className="relative grid size-10 place-items-center rounded-full bg-brand text-sm font-bold text-white">
          {initials}
          <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-white bg-[#71dd37]" />
        </span>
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
              <Dropdown.Label className="px-2 pb-1 pt-1.5 text-[11px] font-bold uppercase tracking-wider text-[#a1acb8]">Switch dashboard</Dropdown.Label>
              {dashboards.map((d) => (
                <Dropdown.Item key={d.href} asChild>
                  <Link href={d.href} className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm outline-none hover:bg-[#f2f4f2] focus:bg-[#f2f4f2]"><LayoutDashboard className="size-4 text-muted" /> {d.label}</Link>
                </Dropdown.Item>
              ))}
              <Dropdown.Separator className="my-1 h-px bg-line" />
            </>
          )}
          <Dropdown.Item asChild>
            <Link href={dashboards.some((d) => d.href === "/dashboard/company") && roleLabel.startsWith("Company") ? "/dashboard/company/account" : "/dashboard/customer/account"} className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm outline-none hover:bg-[#f2f4f2] focus:bg-[#f2f4f2]"><UserRound className="size-4 text-muted" /> My account</Link>
          </Dropdown.Item>
          <form action="/auth/signout" method="post">
            <button className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-accent hover:bg-accent-soft"><LogOut className="size-4" /> Sign out</button>
          </form>
          <p className="px-2 pt-1 text-[11px] text-muted">{email}</p>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
