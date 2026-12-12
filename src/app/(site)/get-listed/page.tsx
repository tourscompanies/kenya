import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, BedDouble, Car, ChevronRight, Compass, Eye, Home, LayoutDashboard, MapPin, MessageSquare, PartyPopper, Plane, Search, ShieldCheck, Star, UserCheck, Users } from "lucide-react";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { LISTING_TYPES } from "@/lib/get-listed";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Get Listed: Add Your Tour Company, Hotel or Car Hire for Free",
  description: "List your tour company, safari lodge, hotel, car hire or travel agency on Tour Companies in Kenya. Free listing, reviewed by our team within 1 to 2 business days.",
  alternates: { canonical: "/get-listed" },
};

const icons = { compass: Compass, bed: BedDouble, car: Car, plane: Plane, users: Users };

export default async function GetListed() {
  const supabase = await createClient();
  const { count } = await supabase.from("companies").select("id", { count: "exact", head: true }).eq("status", "approved").eq("is_sample", false);
  const listed = count ?? 0;
  const stats = [
    [listed >= 100 ? `${Math.floor(listed / 100) * 100}+` : String(listed), "Listed businesses"],
    ["47", "Counties covered"],
    ["Free", "Basic listing"],
  ];
  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#04302a] pb-28 pt-10 text-white md:pt-14">
        {/* Safari photo, softly blurred and tinted so the headline stays easy to read */}
        <Image src="/hero/hero-safari-2000.webp" alt="" fill priority sizes="100vw" className="-z-20 scale-110 object-cover blur-[5px]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#04302ad9_0%,#04302abf_45%,#04302ae6_100%)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,#04302a00_0%,#04302a80_75%)]" />
        <div className="wrap text-center">
          <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-[13px] font-semibold">
            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur"><Home className="size-3.5" /><Link href="/" className="hover:underline">Home</Link><ChevronRight className="size-3.5 opacity-60" />Get Listed</span>
            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/20"><PartyPopper className="size-3.5 text-[#f4b400]" /> Free to list · approval in 1–2 business days</span>
          </div>
          <h1 className="mx-auto max-w-[900px] text-[clamp(34px,5vw,60px)] font-extrabold leading-[1.06] tracking-[-0.035em] [text-shadow:0_2px_24px_#0000004d]">
            Get your travel business found by people <span className="text-accent [text-shadow:0_2px_18px_#00000066]">planning a trip in Kenya</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[640px] text-[16px] text-white/90 md:text-lg">A Kenya-wide tourism directory. Choose the option that matches your business. The rest takes about four minutes.</p>
          <div className="mx-auto mt-8 grid max-w-[760px] grid-cols-3 gap-3">
            {stats.map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 px-3 py-4 ring-1 ring-white/15 backdrop-blur">
                <p className="text-[clamp(22px,3vw,32px)] font-extrabold text-[#ffd166]">{v}</p>
                <p className="text-xs text-white/80 md:text-sm">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap relative z-10 -mt-20">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {LISTING_TYPES.map((t) => {
            const I = icons[t.icon];
            return (
              <Link key={t.slug} href={`/get-listed/${t.slug}`} className={`group relative flex flex-col rounded-[22px] border bg-white p-6 shadow-[0_18px_40px_-24px_#0b2a1c80] transition hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_#0b2a1c99] ${t.popular ? "border-accent ring-2 ring-accent/20" : "border-line"}`}>
                {t.popular && <span className="absolute -top-3 left-5 flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white"><Star className="size-3 fill-current" /> Most listed</span>}
                <span className={`mb-4 grid size-12 place-items-center rounded-2xl ${t.popular ? "bg-accent-soft text-accent" : "bg-brand-mint text-brand"}`}><I className="size-6" /></span>
                <h2 className="text-lg font-extrabold leading-snug">{t.title}</h2>
                <p className="mt-1.5 flex-1 text-sm text-muted">{t.text}</p>
                <span className={`mt-5 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${t.popular ? "bg-accent text-white group-hover:bg-[#d23b00]" : "bg-brand text-white group-hover:bg-[#0b7b6c]"}`}>{t.cta} <ArrowRight className="size-4" /></span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="wrap py-16">
        <div className="text-center">
          <h2 className="text-[clamp(26px,3vw,38px)] font-extrabold tracking-[-0.03em]">How getting listed works</h2>
          <p className="mt-2 text-muted">Short, guided steps. Your draft saves automatically on this device.</p>
        </div>
        <ol className="mt-9 grid gap-4 md:grid-cols-3">
          {[[Search, "Tell us the basics", "About 4 minutes"], [Eye, "Preview your profile", "See it before submitting"], [BadgeCheck, "We review & publish", "Within 1–2 business days"]].map(([I, t, d], i) => {
            const Icon = I as typeof Search;
            return (
              <li key={t as string} className="relative flex items-center gap-4 rounded-[22px] border border-line bg-white p-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-lg font-extrabold text-white">{i + 1}</span>
                <span><strong className="flex items-center gap-2"><Icon className="size-4 text-brand" />{t as string}</strong><span className="text-sm text-muted">{d as string}</span></span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="bg-white py-16">
        <div className="wrap grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-[clamp(26px,3vw,38px)] font-extrabold tracking-[-0.03em]">What you get when you’re listed</h2>
            <p className="mt-2 text-muted">Everything you need to be found, contacted and trusted by travellers researching their trip.</p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                [UserCheck, "Your own profile with photos, contacts and services"],
                [MessageSquare, "Enquiries and booking requests from travellers"],
                [MapPin, "Shown on county, category and map searches"],
                [Star, "Reviews from travellers, checked by our team"],
                [LayoutDashboard, "A dashboard with views, clicks and enquiries"],
                [Compass, "Add tour packages, hotels and vehicles any time"],
              ].map(([I, t]) => {
                const Icon = I as typeof Star;
                return <li key={t as string} className="flex gap-3 rounded-2xl bg-[#f3f6f3] p-4 text-sm font-semibold"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-brand"><Icon className="size-[18px]" /></span>{t as string}</li>;
              })}
            </ul>
          </div>
          <div className="rounded-[28px] bg-[linear-gradient(160deg,#064b43,#0d9482)] p-8 text-white">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#ffd166]">Why businesses trust us</p>
            {[
              [ShieldCheck, "Independent directory", "Free listings are shown fairly. Paid Top 100 placements are always labelled."],
              [UserCheck, "Human review", "Every submission is checked by our team before it goes live. You’ll be notified when it’s approved."],
              [LayoutDashboard, "You stay in control", "Update details, add photos and packages, or hide your listing any time from your dashboard."],
            ].map(([I, t, d]) => {
              const Icon = I as typeof Star;
              return (
                <div key={t as string} className="mt-6 flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/15"><Icon className="size-5" /></span>
                  <span><strong className="block text-lg">{t as string}</strong><span className="text-sm text-white/80">{d as string}</span></span>
                </div>
              );
            })}
            <Link href="/get-listed/tour-operator" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-brand hover:bg-brand-mint">Start free listing <ArrowRight className="size-4" /></Link>
            <p className="mt-2 text-xs text-white/70">No card needed. Edit or hide your listing any time.</p>
          </div>
        </div>
      </section>

      <section className="wrap py-12 text-center">
        <p className="text-sm text-muted">Already listed by us? Find your business and <Link href="/companies" className="font-bold text-brand underline">claim the listing</Link> instead of creating a new one.</p>
      </section>
    </>
  );
}
