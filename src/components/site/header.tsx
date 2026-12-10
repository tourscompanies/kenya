import Link from "next/link";
import { ArrowRight, BadgeCheck, Heart, MessageCircle, ShieldCheck, Trophy, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { getSessionProfile } from "@/lib/supabase/server";
import { getCategories, getCountyStats } from "@/lib/queries";
import { MegaMenu } from "./mega-menu";

export const navLinks = [
  { href: "/companies", label: "Tour Companies" },
  { href: "/packages", label: "Packages" },
  { href: "/hotels", label: "Hotels" },
  { href: "/car-hire", label: "Car Hire" },
  { href: "/counties", label: "Counties" },
  { href: "/experts", label: "Experts" },
  { href: "/top-companies", label: "Top 100" },
];

export async function Header() {
  const [{ user, profile, supabase }, categories, counties] = await Promise.all([getSessionProfile(), getCategories(), getCountyStats()]);
  const { data: styleRows } = await supabase.rpc("package_styles");
  const styles = ((styleRows ?? []) as { travel_style: string }[]).map((r) => r.travel_style).filter(Boolean);
  const dashHref = profile?.role === "admin" ? "/admin" : "/dashboard";
  return (
    <>
      <div className="hidden bg-brand-deep text-xs text-[#dbe6dc] md:block">
        <div className="wrap flex justify-between py-[7px]">
          <span className="flex gap-5">
            <span className="flex items-center gap-1.5"><BadgeCheck className="size-3.5" /> No booking fees</span>
            <span className="flex items-center gap-1.5"><MessageCircle className="size-3.5" /> Enquire directly with operators</span>
            <span className="hidden items-center gap-1.5 lg:flex"><ShieldCheck className="size-3.5" /> Licence information before you book</span>
          </span>
          <span className="flex gap-5">
            <Link href="/#guide" className="hover:underline">Travel help</Link>
            <Link href="/for-businesses" className="hover:underline">For businesses</Link>
            <Link href="/partners" className="hover:underline">Partners</Link>
            <a href="https://www.tra.go.ke/" target="_blank" rel="noopener" className="hover:underline">Tourism regulator ↗</a>
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="wrap relative flex h-[68px] items-center justify-between gap-4 lg:h-[76px]">
          <Logo />
<MegaMenu categories={categories} counties={counties} styles={styles} />
          <div className="flex items-center gap-2 md:gap-3.5">
            {user ? (
              <>
                <Link href="/dashboard/customer/saved" aria-label="Saved" className="hidden size-10 place-items-center rounded-full hover:bg-brand-mint sm:grid"><Heart className="size-5" /></Link>
                <Link href={dashHref} aria-label="My account" className="hidden size-10 place-items-center rounded-full hover:bg-brand-mint sm:grid"><UserRound className="size-5" /></Link>
                <Button asChild size="sm" className="h-10 px-4">
                  <Link href={dashHref}>Dashboard <ArrowRight /></Link>
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" aria-label="Sign in" className="hidden size-10 place-items-center rounded-full border border-line hover:border-brand hover:text-brand xl:grid 2xl:hidden"><UserRound className="size-5" /></Link>
                <Button asChild variant="outline" className="hidden 2xl:inline-flex">
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm" className="hidden h-10 px-4 sm:inline-flex">
                  <Link href="/get-listed">List your company <ArrowRight /></Link>
                </Button>
              </>
            )}
            <Link href="/top-companies" className="relative flex items-center gap-1 overflow-hidden rounded-full bg-[linear-gradient(135deg,#ffd76a,#f4b400_45%,#e08a00)] px-3 py-1.5 text-xs font-extrabold text-[#3d2600] ring-2 ring-[#ffe9a8] xl:hidden">
              <span className="top100-ping pointer-events-none absolute inset-0 rounded-full" aria-hidden />
              <Trophy className="relative size-4 text-[#7a4a00]" /> <span className="relative">Top 100</span>
            </Link>
            <MobileNav links={[...navLinks, ...(user ? [{ href: dashHref, label: "Dashboard" }] : [{ href: "/get-listed", label: "List your company" }, { href: "/login", label: "Sign in" }])]} />
          </div>
        </div>
      </header>
    </>
  );
}
