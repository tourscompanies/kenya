"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, Home, Inbox, Star, UserRound } from "lucide-react";
import { AccountMenu, NotificationsBell } from "./topbar";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard/customer", label: "Home", icon: Home, exact: true },
  { href: "/packages", label: "Explore", icon: Compass, external: true },
  { href: "/dashboard/customer/enquiries", label: "Trips", icon: Inbox },
  { href: "/dashboard/customer/saved", label: "Saved", icon: Heart },
  { href: "/dashboard/customer/reviews", label: "Reviews", icon: Star },
  { href: "/dashboard/customer/account", label: "Profile", icon: UserRound },
];

/** Wander-style traveller area: soft cream canvas, floating icon rail, bottom bar on phones. */
export function TravellerShell({ name, email, dashboards, children }: { name: string; email: string; dashboards: { href: string; label: string }[]; children: React.ReactNode }) {
  const path = usePathname();
  const active = (n: (typeof NAV)[number]) => (n.exact ? path === n.href : path.startsWith(n.href));
  // The home page is the full Wander canvas with its own menu; keep only the account menu floating on top.
  if (path === "/dashboard/customer")
    return (
      <div className="relative">
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-white/80 p-1 shadow backdrop-blur max-[520px]:hidden">
          <NotificationsBell />
          <AccountMenu name={name} email={email} roleLabel="Traveller" dashboards={dashboards} />
        </div>
        {children}
      </div>
    );
  return (
    <div className="min-h-dvh bg-[#f3efe8] text-[#14233a]">
      <aside className="fixed inset-y-4 left-4 z-30 hidden w-[92px] flex-col items-center rounded-[30px] bg-[#f7f4ee] py-5 shadow-[8px_8px_20px_#ddd6c9,-8px_-8px_20px_#ffffff] md:flex">
        <Link href="/" className="mb-6 flex flex-col items-center text-[11px] font-extrabold text-brand" aria-label="Tour Companies in Kenya home">
          <svg viewBox="0 0 40 24" className="h-6 w-10" aria-hidden><path d="M2 14c6-6 12-6 18 0s12 6 18 0" fill="none" stroke="#118743" strokeWidth="3.2" strokeLinecap="round" /><path d="M2 20c6-6 12-6 18 0s12 6 18 0" fill="none" stroke="#cf2028" strokeWidth="3.2" strokeLinecap="round" /></svg>
          TCK
        </Link>
        <nav className="flex flex-1 flex-col gap-3" aria-label="Traveller menu">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active(n) ? "page" : undefined}
              className={cn(
                "flex size-[66px] flex-col items-center justify-center gap-1 rounded-[20px] text-[11px] font-semibold transition",
                active(n) ? "bg-brand text-white shadow-[0_10px_20px_-8px_#118743]" : "text-[#3d4b5c] shadow-[4px_4px_10px_#e2dbcf,-4px_-4px_10px_#ffffff] hover:text-brand",
              )}
            >
              <n.icon className="size-5" />
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="md:pl-[124px]">
        <header className="flex items-center justify-end gap-2 px-4 pt-4 md:px-8">
          <NotificationsBell />
          <AccountMenu name={name} email={email} roleLabel="Traveller" dashboards={dashboards} />
        </header>
        <main className="px-4 pb-28 pt-2 md:px-8 md:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-[24px] bg-[#f7f4ee] p-2 shadow-[0_10px_30px_-10px_#0003] md:hidden" aria-label="Traveller menu">
        {NAV.filter((n) => n.label !== "Reviews").map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n) ? "page" : undefined} className={cn("flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[10px] font-semibold", active(n) ? "bg-brand text-white" : "text-[#3d4b5c]")}>
            <n.icon className="size-5" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Soft "neumorphic" card used across the traveller pages. */
export function SoftCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-[28px] bg-[#f7f4ee] p-5 shadow-[8px_8px_22px_#ddd6c9,-8px_-8px_22px_#ffffff]", className)}>{children}</div>;
}
