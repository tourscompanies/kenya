import { Suspense } from "react";
import type { Metadata } from "next";
import { Sparkles } from "@/lib/icons";
import { PricingPlans } from "./plans";
import { FoundingOffer } from "./founding-offer";
import { RefCapture } from "./ref-capture";
import { getViewer } from "@/lib/viewer";
import { createClient } from "@/lib/supabase/server";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";
import { formatKes, canonicalAlt } from "@/lib/utils";
import { VERIFICATION_PRICE } from "@/lib/plans";
import { VerifiedTick } from "@/components/site/verified-tick";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pricing: Get Featured on Tour Companies in Kenya",
  description: "Plans for tour companies, hotels, car hire and travel agencies in Kenya: get featured on the homepage, county pages and travellers’ dashboards, rank higher and capture more enquiries.",
  alternates: canonicalAlt("/pricing"),
};

async function AccountPlans() {
  const v = await getViewer();
  let current = "Free";
  if (v?.company) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("plan_level", { cid: v.company.id });
    current = PLAN_LEVEL_NAMES[Number(data ?? 0)] ?? "Free";
  }
  return <PricingPlans signedIn={!!v} hasCompany={!!v?.company} current={v?.company ? current : null} />;
}

export default function Pricing() {
  return (
    <div className="bg-paper">
      <section className="relative isolate overflow-hidden bg-brand-deep text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,var(--color-brand)_0%,transparent_65%),radial-gradient(ellipse_at_bottom_left,var(--color-brand-dark)_0%,transparent_55%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-36 -z-10 size-[420px] rounded-full border border-white/10 sm:size-[600px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 -z-10 size-[340px] rounded-full border border-white/10 sm:size-[440px]" />
        <div className="wrap py-14 text-center sm:py-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-[0.17em] text-white"><Sparkles className="size-4" /> Tourism business memberships</span>
          <h1 className="mx-auto mt-6 max-w-[830px] text-[clamp(34px,5.1vw,62px)] font-extrabold leading-[1.12] tracking-[-0.045em]">Reach more travellers.<br /><span className="text-[#ffc8b2]">Grow your tourism business.</span></h1>
          <p className="mx-auto mt-5 max-w-[640px] text-sm leading-relaxed text-brand-mint sm:text-base">Premium visibility for Kenyan tour operators, travel agencies, hotels, lodges, guides and car hire businesses. Connect with travellers directly, without booking commission.</p>
          <div className="mx-auto mt-9 flex max-w-[760px] flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs font-semibold text-brand-mint sm:text-sm">
            {["Direct customer enquiries","Zero booking commission","Flexible membership periods"].map(t => <span key={t} className="inline-flex items-center gap-2"><span className="grid size-5 place-items-center rounded-full bg-white/10 text-[#ffc8b2]">✓</span>{t}</span>)}
          </div>
        </div>
      </section>
      <RefCapture />
      <Suspense fallback={null}><FoundingOffer /></Suspense>
      <div className="wrap pb-8 pt-12 text-center">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-accent-dark">Choose your level</p>
        <h2 className="mt-2 text-[clamp(27px,3.5vw,40px)] font-extrabold text-brand-deep">A plan for every ambition</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-muted">Start with a free business listing, or invest in wider visibility and dedicated marketing support.</p>
      </div>
      <Suspense fallback={<div className="wrap min-h-96 text-center text-muted" role="status">Loading membership options…</div>}>
        <AccountPlans />
      </Suspense>
      <section className="border-y border-line bg-white section-space">
        <div className="wrap">
          <p className="text-center text-xs font-extrabold uppercase tracking-[0.18em] text-accent-dark">Build confidence & visibility</p>
          <h2 className="mt-2 text-center text-[clamp(25px,3.2vw,38px)] font-extrabold text-brand-deep">Make your business stand out</h2>
          <div className="mx-auto mt-8 grid max-w-[1080px] gap-5 md:grid-cols-3">
            <article className="flex flex-col rounded-[24px] border border-line bg-paper p-6">
              <span className="grid size-12 place-items-center rounded-2xl bg-[#e8f3fd]"><VerifiedTick size={28} /></span>
              <h3 className="mt-5 text-xl font-extrabold">Verified business</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">Annual document-review fee. The blue tick is issued only after successful registration and applicable licence checks.</p>
              <p className="mt-5 text-2xl font-extrabold text-brand-deep">{formatKes(VERIFICATION_PRICE)}<span className="text-xs font-medium text-muted"> / year</span></p>
              <Link href="/dashboard/company/verification" className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-brand-deep px-3 text-sm font-bold text-white hover:bg-brand-dark">Get verified</Link>
            </article>
            <article className="flex flex-col rounded-[24px] border border-accent/30 bg-gradient-to-br from-accent-soft to-white p-6">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-xl text-accent-dark">★</span>
              <h3 className="mt-5 text-xl font-extrabold">Membership badges</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">Paid membership badges distinguish your plan. Gold and higher plans qualify for category and county featured placements.</p>
              <p className="mt-5 text-sm font-bold text-accent-dark">Included in all paid plans</p>
              <a href="#plans" className="mt-5 flex min-h-12 items-center justify-center rounded-xl border border-accent/40 px-3 text-sm font-bold text-accent-dark hover:bg-accent-soft">Explore memberships</a>
            </article>
            <article className="flex flex-col rounded-[24px] border border-brand/20 bg-brand-mint/40 p-6">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-mint text-xl text-brand-deep">🏆</span>
              <h3 className="mt-5 text-xl font-extrabold">Top 100 rank</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">Bid for a numbered spot on the Top 100 boards for Kenya, your county or your category. Paid spots are labelled Sponsored.</p>
              <p className="mt-5 text-sm font-bold text-brand-deep">From KSh 100</p>
              <Link href="/top-100-companies" className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-brand-deep px-3 text-sm font-bold text-white hover:bg-brand-dark">Claim a rank</Link>
            </article>
          </div>
        </div>
      </section>
      <section className="wrap section-space">
        <div className="mx-auto max-w-[1080px] overflow-hidden rounded-[28px] border border-line bg-white shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-6 bg-brand-deep p-6 text-white sm:p-9">
            <div className="max-w-[650px]">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#ffc8b2]">Beyond membership</p>
              <h2 className="mt-2 text-[clamp(25px,3vw,36px)] font-extrabold">Premium advertising</h2>
              <p className="mt-3 text-sm leading-relaxed text-brand-mint">Request a targeted campaign with sponsored placements, content or dedicated advertising inventory. Rates are subject to availability.</p>
            </div>
            <Link href="/contact-us" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent-dark px-5 text-sm font-bold text-white hover:bg-accent">Request advertising</Link>
          </div>
          <div className="grid gap-px bg-line md:grid-cols-2">
            {[
              ["Guaranteed homepage sponsored slot", 15000, "month"],
              ["Category sponsorship", 10000, "month"],
              ["County sponsorship", 7500, "month"],
              ["Featured safari package", 3500, "month"],
              ["Featured hotel or lodge", 5000, "month"],
              ["Featured car hire", 3500, "month"],
              ["Sponsored blog article", 15000, "article"],
              ["Homepage banner advertisement", 35000, "month"],
              ["Category banner advertisement", 20000, "month"],
              ["Newsletter advertisement", 10000, "campaign"],
              ["Exclusive category sponsorship", 50000, "month"],
            ].map(([name, price, unit]) => (
              <div key={String(name)} className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-white px-5 py-5 sm:px-7">
                <span className="text-sm font-semibold">{name}</span>
                <span className="text-sm font-extrabold tabular-nums text-brand-deep">{formatKes(Number(price))}<span className="font-normal text-muted"> / {unit}</span></span>
              </div>
            ))}
          </div>
          <p className="border-t border-line px-6 py-5 text-xs leading-relaxed text-muted">All paid placements are labelled advertising or sponsored. Our team confirms availability, dates and deliverables before payment.</p>
        </div>
      </section>
      <section className="wrap pb-14">
        <div className="mx-auto max-w-[900px]">
          <h2 className="mb-6 text-center text-[clamp(25px,3vw,34px)] font-extrabold text-brand-deep">Frequently asked questions</h2>
          <div className="space-y-3">
            {[
              ["Can I list my business for free?", "Yes. Create or claim a free business profile, choose relevant categories and receive direct enquiries."],
              ["Do you charge a commission on bookings?", "No. Membership is a marketing and visibility service. Customers contact your business directly and arrange their bookings with you."],
              ["How do annual and six-month plans work?", "Six-month memberships save 10% and yearly memberships save 20% compared with monthly billing. The total is shown before checkout."],
              ["Will I always appear on the homepage?", "Platinum and Enterprise qualify for homepage featured placement, subject to available space and staff-managed ordering. Guaranteed sponsored slots are sold separately, subject to availability."],
              ["What is the Founding Member offer?", "Our first 100 paying members get Gold for 12 months at KSh 18,000 (normally KSh 33,600), the Verified badge fee waived, a Founding Member badge, and the same price at every renewal while they stay."],
              ["How does the referral reward work?", "Every member has a referral code in their dashboard. When another business uses your link and pays for its first plan, both of you get one extra month free."],
              ["How do I activate a membership?", "Sign in with your business account, choose a plan and billing period, and proceed to Paystack checkout when available. Our team activates your plan after confirming payment."],
            ].map(([question, answer]) => (
              <details key={question} className="group rounded-2xl border border-line bg-white px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-brand-deep [&::-webkit-details-marker]:hidden">{question}<span aria-hidden="true" className="text-xl text-accent-dark transition group-open:rotate-45">+</span></summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-muted">Need a tailored campaign? <Link href="/contact-us" className="font-bold text-brand-deep underline">Contact our team</Link>.</p>
        </div>
      </section>
    </div>
  );
}
