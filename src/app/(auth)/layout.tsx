import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MapPin, MessageSquare, ShieldCheck } from "@/lib/icons";
import { Logo } from "@/components/site/logo";

const perks = [
  [MapPin, "Every county, one place", "Safari operators, travel agencies, hotels and car hire across all 47 counties."],
  [MessageSquare, "Enquire for free", "Message companies directly and follow every reply from your dashboard."],
  [BadgeCheck, "Grow your business", "Businesses get a free profile, enquiries and promotion tools."],
] as const;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-[#f4f7f5] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Photo panel (desktop) */}
      <aside className="relative isolate hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
        <Image src="/hero/hero-safari-2000.webp" alt="" fill priority sizes="55vw" className="-z-20 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#04302a66_0%,#04302a59_22%,#04302ad1_48%,#04302af2_72%,#04302afa_100%)]" />
        <Logo light className="w-fit" />
        <div className="max-w-[540px] text-white">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9ee6d9]">Tour Companies in Kenya</p>
          <p className="mt-3 text-[clamp(30px,3vw,44px)] font-extrabold leading-[1.1] tracking-[-0.02em]">Plan your Kenya trip with <span className="text-accent">trusted local companies</span>.</p>
          <ul className="mt-8 grid gap-4">
            {perks.map(([Icon, t, d]) => (
              <li key={t} className="flex gap-3.5 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-md">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15"><Icon className="size-5" /></span>
                <span>
                  <strong className="block text-[15px]">{t}</strong>
                  <span className="text-sm text-white/80">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Form side */}
      <main className="flex flex-col">
        {/* Photo strip (phones and tablets) */}
        <div className="relative isolate h-40 overflow-hidden lg:hidden">
          <Image src="/hero/hero-safari-1024.webp" alt="" fill priority sizes="(min-width:1024px) 1px, 100vw" className="-z-20 object-cover" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#04302a59,#04302acc)]" />
          <div className="absolute left-5 top-5"><Logo light size="sm" /></div>
        </div>
        <div className="relative z-10 -mt-8 flex flex-1 flex-col justify-center px-4 pb-10 sm:px-8 lg:mt-0 lg:px-12 lg:py-12">
          <div className="mx-auto w-full max-w-[440px] rounded-[28px] bg-white p-6 shadow-[0_24px_60px_-30px_#0b2a1c59] ring-1 ring-[#e6ebe3] sm:p-9">
            {children}
          </div>
          <p className="mx-auto mt-6 flex items-center gap-1.5 text-xs text-muted">
            <ShieldCheck className="size-3.5 text-brand" /> Secure sign-in · No booking fees ·{" "}
            <Link href="/" className="font-semibold text-brand hover:underline">Back to the site</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
