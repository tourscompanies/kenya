import type { Metadata } from "next";
import { Sparkles } from "@/lib/icons";
import { PricingPlans } from "./plans";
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

export default async function Pricing() {
  const v = await getViewer();
  let current = "Free";
  if (v?.company) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("plan_level", { cid: v.company.id });
    current = PLAN_LEVEL_NAMES[Number(data ?? 0)] ?? "Free";
  }
  return (
    <div className="bg-[#f6f8f5]">
      <section className="wrap pb-6 pt-12 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent"><Sparkles className="size-3.5" /> Tourism marketing plans</span>
        <h1 className="mx-auto mt-4 max-w-[760px] text-[clamp(32px,4.4vw,54px)] font-extrabold leading-[1.08] tracking-[-0.035em]">Plans built for Kenyan tourism businesses</h1>
        <p className="mx-auto mt-3 max-w-[620px] text-muted">Reach travellers searching for Kenyan tourism businesses. Receive direct enquiries with zero booking commission.</p>
      </section>
      <PricingPlans signedIn={!!v} hasCompany={!!v?.company} current={v?.company ? current : null} />
      <section className="wrap pb-10 pt-6">
        <h2 className="mb-5 text-center text-[clamp(24px,2.6vw,34px)] font-bold tracking-[-0.02em]">Badges that win trust</h2>
        <div className="mx-auto grid max-w-[980px] gap-5 md:grid-cols-3">
          <div className="rounded-[22px] bg-white p-6 shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3]">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#e8f3fd]"><VerifiedTick size={28} /></span>
            <h3 className="mt-4 text-lg font-bold">Verified business</h3>
            <p className="mt-1 text-sm text-muted">Annual document-review fee. The blue tick is issued only after successful registration and applicable licence checks.</p>
            <p className="mt-4 text-2xl font-bold text-brand">{formatKes(VERIFICATION_PRICE)}<span className="text-sm font-medium text-muted"> / year</span></p>
            <Link href="/dashboard/company/verification" className="mt-4 flex h-11 items-center justify-center rounded-xl bg-[#1d8fe6] text-sm font-bold text-white hover:bg-[#1677c4]">Get verified</Link>
          </div>
          <div className="rounded-[22px] bg-white p-6 shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3]">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#fff4d6] text-xl">★</span>
            <h3 className="mt-4 text-lg font-bold">Membership badges</h3>
            <p className="mt-1 text-sm text-muted">Paid membership badges distinguish your plan. Gold and higher plans qualify for category and county featured placements.</p>
            <p className="mt-4 text-sm font-semibold text-[#8a5a15]">Included in Standard, Gold, Platinum and Enterprise</p>
            <a href="#plans" className="mt-4 flex h-11 items-center justify-center rounded-xl border border-line text-sm font-bold hover:border-brand hover:text-brand">See plans</a>
          </div>
          <div className="rounded-[22px] bg-white p-6 shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3]">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#fdeee6] text-xl">🏆</span>
            <h3 className="mt-4 text-lg font-bold">Top 100 rank</h3>
            <p className="mt-1 text-sm text-muted">Bid for a numbered spot on the Top 100 boards for Kenya, your county or your category. Shown as Sponsored.</p>
            <p className="mt-4 text-sm font-semibold text-accent">From KSh 100</p>
            <Link href="/top-100-companies" className="mt-4 flex h-11 items-center justify-center rounded-xl border border-line text-sm font-bold hover:border-brand hover:text-brand">Claim a rank</Link>
          </div>
        </div>
      </section>
      <section className="wrap pb-10 pt-8">
        <div className="mx-auto max-w-[980px]">
          <h2 className="text-center text-[clamp(24px,2.6vw,34px)] font-bold">Premium advertising</h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-muted">Request a campaign tailored to your audience, subject to availability. All paid placements are labelled as advertising or sponsored.</p>
          <div className="mt-6 overflow-hidden rounded-[22px] border border-line bg-white">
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
              <div key={String(name)} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-3 last:border-0 sm:px-6">
                <span className="text-sm font-semibold">{name}</span>
                <span className="text-sm font-bold text-brand">{formatKes(Number(price))}<span className="font-normal text-muted"> / {unit}</span></span>
              </div>
            ))}
          </div>
          <Link href="/contact-us" className="mx-auto mt-5 flex w-fit items-center justify-center rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white">Request advertising</Link>
          <p className="mt-3 text-center text-xs text-muted">Campaigns are arranged with our team; availability, placement dates and deliverables are confirmed before payment. Membership featured eligibility is subject to available space and staff-managed ordering.</p>
        </div>
      </section>
      <section className="wrap pb-16 pt-4 text-center text-sm text-muted">
        <p>Paid plans open Paystack checkout when available. Our team activates your plan after confirming payment.</p>
      </section>
    </div>
  );
}
