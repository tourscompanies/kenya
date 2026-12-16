"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Compass, Crown, Heart, Home, Inbox, Search, Star, Trophy, UserRound } from "@/lib/icons";
import { Logo } from "@/components/site/logo";
import { AccountMenu, NotificationsBell } from "./topbar";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard/customer", label: "Home", icon: Home, exact: true },
  { href: "/dashboard/customer/enquiries", label: "My trips", short: "Trips", icon: Inbox },
  { href: "/dashboard/customer/saved", label: "Saved", icon: Heart },
  { href: "/dashboard/customer/reviews", label: "My reviews", short: "Reviews", icon: Star },
  { href: "/dashboard/customer/account", label: "Profile", icon: UserRound },
];

/** Traveller area: light sidebar on desktop, bottom bar on phones, search and account in the top bar. */
export function TravellerShell({ name, email, dashboards, children }: { name: string; email: string; dashboards: { href: string; label: string }[]; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const active = (n: (typeof NAV)[number]) => (n.exact ? path === n.href : path.startsWith(n.href));
  return (
    <div data-dash className="min-h-dvh bg-[#f2eee8] bg-[linear-gradient(180deg,#f4efe8_0%,#f1f1ec_45%,#e2efea_100%)] bg-fixed text-[#1d2420]">
      <aside className="fixed inset-y-4 left-4 z-30 hidden w-[240px] flex-col rounded-[26px] bg-[#fcfbf9] px-4 py-5 shadow-[0_24px_60px_-30px_#3b2a1a55] ring-1 ring-[#efebe4] lg:flex" aria-label="Traveller menu">
        <div className="px-2"><Logo size="sm" /></div>
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {NAV.map((n) => (
            <Link prefetch={false}
              key={n.href}
              href={n.href}
              aria-current={active(n) ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition",
                active(n) ? "bg-[#fdeee6] text-[#EF4300] ring-1 ring-[#fbdccb]" : "font-medium text-[#4a524d] hover:bg-[#f4f1ec] hover:text-[#0d9482]",
              )}
            >
              <n.icon className={cn("size-[19px]", active(n) ? "text-[#EF4300]" : "text-[#7d837f] group-hover:text-[#0d9482]")} />
              {n.label}
            </Link>
          ))}
          <Link prefetch={false} href="/companies" className="group mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-[#4f5f55] transition hover:bg-[#f1f6f0] hover:text-[#0d9482]">
            <Compass className="size-[19px] text-[#7d837f] group-hover:text-[#0d9482]" /> Explore Kenya
          </Link>
          <Link prefetch={false} href="/top-100-companies" className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-[#4a524d] transition hover:bg-[#f4f1ec] hover:text-[#0d9482]">
            <Trophy className="size-[19px] text-[#7d837f] group-hover:text-[#0d9482]" /> Top 100 companies
          </Link>
          <Link prefetch={false} href="/packages" className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-[#4a524d] transition hover:bg-[#f4f1ec] hover:text-[#0d9482]">
            <Crown className="size-[19px] text-[#7d837f] group-hover:text-[#0d9482]" /> Featured packages
          </Link>
        </nav>
        <Link prefetch={false} href="/packages" className="relative overflow-hidden rounded-[20px] bg-[linear-gradient(140deg,#EF4300_0%,#d9814a_38%,#5aa58a_72%,#0D9482_100%)] p-4 text-white">
          <span className="absolute -right-6 -top-8 size-24 rounded-full bg-white/15" aria-hidden />
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/85">Next adventure</p>
          <p className="mt-1 font-extrabold leading-snug">Compare tours from Kenyan operators</p>
          <span className="mt-3 inline-flex rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-[#0d9482]">Browse tours</span>
        </Link>
      </aside>

      <div className="lg:pl-[272px]">
        <header className="sticky top-0 z-20 bg-[#f4efe8]/75 backdrop-blur-md lg:bg-transparent lg:backdrop-blur-none">
          <div className="mx-auto flex h-[68px] max-w-[1400px] items-center gap-3 px-4 md:px-7">
            <Logo size="header" className="mr-auto lg:hidden" />
            <form
              role="search"
              className="hidden flex-1 md:block"
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
                router.push(q ? `/companies?q=${encodeURIComponent(q)}` : "/companies");
              }}
            >
              <label className="flex h-12 w-full max-w-md items-center gap-2.5 rounded-full bg-white px-5 shadow-[0_6px_18px_-12px_#3b2a1a66] ring-1 ring-[#efebe4] transition focus-within:ring-[#0d9482]/50">
                <Search className="size-[18px] text-[#8a978e]" />
                <input name="q" placeholder="Search tours, hotels, companies…" aria-label="Search" className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa79e]" />
              </label>
            </form>
            <span className="flex-1 md:hidden" />
            <NotificationsBell />
            <AccountMenu name={name} email={email} roleLabel="Traveller" dashboards={dashboards} />
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 pb-[calc(92px+env(safe-area-inset-bottom))] pt-6 md:px-7 lg:pb-12">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-white px-1.5 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_#0b2a1c14] lg:hidden" aria-label="Traveller menu">
        {NAV.map((n) => (
          <Link prefetch={false} key={n.href} href={n.href} aria-current={active(n) ? "page" : undefined} className={cn("flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-xs font-bold transition", active(n) ? "bg-[#fdeee6] text-[#EF4300]" : "text-[#56645b]")}>
            <n.icon className="size-5" />
            {n.short ?? n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Card used across the traveller pages. */
export function SoftCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-[22px] bg-white p-5 ring-1 ring-[#efebe4] shadow-[0_1px_2px_#3b2a1a08,0_14px_30px_-22px_#3b2a1a40]", className)}>{children}</div>;
}
