import Link from "next/link";
import { BadgeCheck, MessageCircle, ShieldCheck, Trophy } from "@/lib/icons";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { createPublicClient } from "@/lib/supabase/public";
import { HeaderAccount } from "./header-account";
import { getCategories, getCountyStats } from "@/lib/queries";
import { MegaMenu } from "./mega-menu";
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
  const styles = ((styleRows ?? []) as { travel_style: string }[]).map((r) => r.travel_style).filter(Boolean);
  return (
    <>
      <div className="hidden bg-brand-deep text-xs text-[#dbe6dc] lg:block">
        <div className="wrap flex justify-between py-[7px]">
          <span className="flex gap-5">
            <span className="flex items-center gap-1.5"><BadgeCheck className="size-3.5" /> No booking fees</span>
            <span className="flex items-center gap-1.5"><MessageCircle className="size-3.5" /> Enquire directly with operators</span>
            <span className="hidden items-center gap-1.5 lg:flex"><ShieldCheck className="size-3.5" /> Licence information before you book</span>
          </span>
          <span className="flex items-center gap-5">
            <Link href="/#guide" className="hover:underline">Travel help</Link>
            <Link href="/for-businesses" className="hover:underline">For businesses</Link>
            <Link href="/partners" className="hover:underline">Partners</Link>
            <a href="https://www.tra.go.ke/" target="_blank" rel="noopener" className="hover:underline">Tourism regulator ↗</a>
            <LanguageSwitcher variant="full" dark className="-my-1.5 h-7 px-2 text-xs" />
          </span>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="wrap relative flex h-[68px] items-center justify-between gap-4 lg:h-[76px]">
          <Logo />
<MegaMenu categories={categories} counties={counties} styles={styles} />
          <div className="flex items-center gap-2 md:gap-3.5">
            <HeaderAccount />
            <Link href="/top-100-companies" className="relative flex h-9 items-center gap-1 overflow-hidden rounded-full bg-[linear-gradient(135deg,#ffd76a,#f4b400_45%,#e08a00)] px-3 text-xs font-extrabold text-[#3d2600] ring-2 ring-[#ffe9a8] xl:hidden">
              <span className="top100-ping pointer-events-none absolute inset-0 rounded-full" aria-hidden />
              <Trophy className="relative size-4 text-[#7a4a00]" /> <span className="relative">Top 100</span>
            </Link>
            <LanguageSwitcher variant="icon" className="lg:hidden" />
            <MobileNav categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} counties={[...counties].sort((a, b) => b.companies - a.companies).slice(0, 8).map((c) => ({ slug: c.slug, name: c.name }))} />
          </div>
        </div>
      </header>
    </>
  );
}
