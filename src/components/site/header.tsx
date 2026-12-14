import Link from "next/link";
import { BadgeCheck, MessageCircle, ShieldCheck, Trophy } from "@/lib/icons";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { createPublicClient } from "@/lib/supabase/public";
import { HeaderAccount } from "./header-account";
import { getCategories, getCountyStats } from "@/lib/queries";
import { MegaMenu } from "./mega-menu";
import { TRAVEL_STYLES } from "@/lib/constants";
import { LanguageSwitcher } from "@/components/site/language-switcher";

export const navLinks = [
  { href: "/companies", label: "Tour Companies" },
  { href: "/packages", label: "Packages" },
  { href: "/hotels", label: "Hotels" },
  { href: "/car-hire", label: "Car Hire" },
  { href: "/counties", label: "Counties" },
  { href: "/experts", label: "Experts" },
  { href: "/top-100-companies", label: "Top 100" },
];

export async function Header() {
  const [categories, counties, { data: styleRows }] = await Promise.all([getCategories(), getCountyStats(), createPublicClient().rpc("package_styles")]);
  const styles = [...new Set([...TRAVEL_STYLES, ...((styleRows ?? []) as { travel_style: string }[]).map(r => r.travel_style).filter(Boolean)])];
  return (
    <>
      <div className="hidden bg-brand-deep text-[12px] font-medium text-[#dbe6dc] lg:block">
        <div className="wrap flex h-9 items-center justify-between 2xl:w-[min(1440px,calc(100%_-_2*var(--page-gutter)))]">
          <span className="flex items-center gap-5">
            <span className="flex items-center gap-1.5"><BadgeCheck className="size-3.5 text-[#6fd0bf]" /> No booking fees</span>
            <span className="flex items-center gap-1.5"><MessageCircle className="size-3.5 text-[#6fd0bf]" /> Enquire directly with operators</span>
            <span className="hidden items-center gap-1.5 xl:flex"><ShieldCheck className="size-3.5 text-[#6fd0bf]" /> Licence information before you book</span>
          </span>
          <span className="flex items-center gap-4">
            <Link href="/#guide" className="hover:text-white">Travel help</Link>
            <Link href="/for-businesses" className="hover:text-white">For businesses</Link>
            <Link href="/partners" className="hover:text-white">Partners</Link>
            <a href="https://www.tra.go.ke/" target="_blank" rel="noopener" className="hover:text-white">Tourism regulator ↗</a>
            <span className="h-4 w-px bg-white/20" aria-hidden />
            <LanguageSwitcher variant="full" dark className="h-[26px] gap-1 px-2 text-[11.5px]" />
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="site-header-row relative mx-auto flex h-[var(--site-header-height)] w-full max-w-[1240px] items-center justify-between gap-2 px-4 max-[380px]:flex-wrap max-[380px]:content-center max-[380px]:gap-y-1.5 sm:gap-3 md:w-[calc(100%_-_2*var(--page-gutter))] md:px-0 xl:justify-start xl:gap-3 2xl:max-w-[1440px] 2xl:gap-5">
          <span className="flex min-w-0 shrink-0 items-center gap-3 sm:gap-4">
            <MobileNav categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} counties={[...counties].sort((a, b) => b.companies - a.companies).slice(0, 8).map((c) => ({ slug: c.slug, name: c.name }))} />
            <Logo size="header" className="min-h-11 py-1 max-[419px]:[&_img]:h-6" />
          </span>
<MegaMenu categories={categories} counties={counties} styles={styles} />
          <div className="site-header-actions ml-auto flex shrink-0 items-center gap-1.5 max-[380px]:w-full max-[380px]:justify-end sm:gap-2 md:gap-3.5 xl:ml-0 xl:gap-2">
            <Link href="/top-100-companies" className="relative flex h-9 shrink-0 items-center gap-0.5 overflow-hidden rounded-full bg-[linear-gradient(135deg,#ffd76a,#f4b400_45%,#e08a00)] px-1.5 text-[10px] font-extrabold sm:px-3 sm:text-xs text-[#3d2600] ring-2 ring-[#ffe9a8] xl:hidden">
              <span className="top100-ping pointer-events-none absolute inset-0 rounded-full" aria-hidden />
              <Trophy className="relative size-3.5 shrink-0 text-[#7a4a00] sm:size-4" /> <span className="relative whitespace-nowrap">Top 100</span>
            </Link>
            <LanguageSwitcher variant="header" className="lg:hidden" />
            <HeaderAccount />
          </div>
        </div>
      </header>
    </>
  );
}
