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
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent"><Sparkles className="size-3.5" /> Launch pricing</span>
        <h1 className="mx-auto mt-4 max-w-[760px] text-[clamp(32px,4.4vw,54px)] font-extrabold leading-[1.08] tracking-[-0.035em]">Plans built for Kenyan tourism businesses</h1>
        <p className="mx-auto mt-3 max-w-[620px] text-muted">Get featured, capture more enquiries and rank above competitors on a Kenya-wide travel directory.</p>
      </section>
      <PricingPlans signedIn={!!v} hasCompany={!!v?.company} current={v?.company ? current : null} />
      <section className="wrap pb-10 pt-6">
        <h2 className="mb-5 text-center text-[clamp(24px,2.6vw,34px)] font-bold tracking-[-0.02em]">Badges that win trust</h2>
        <div className="mx-auto grid max-w-[980px] gap-5 md:grid-cols-3">
          <div className="rounded-[22px] bg-white p-6 shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3]">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#e8f3fd]"><VerifiedTick size={28} /></span>
            <h3 className="mt-4 text-lg font-bold">Verified business</h3>
            <p className="mt-1 text-sm text-muted">Blue tick next to your name everywhere on the site, after we check your registration and licence.</p>
            <p className="mt-4 text-2xl font-bold text-brand">{formatKes(VERIFICATION_PRICE)}<span className="text-sm font-medium text-muted"> / year</span></p>
            <Link href="/dashboard/company/verification" className="mt-4 flex h-11 items-center justify-center rounded-xl bg-[#1d8fe6] text-sm font-bold text-white hover:bg-[#1677c4]">Get verified</Link>
          </div>
          <div className="rounded-[22px] bg-white p-6 shadow-[0_10px_30px_-20px_#0b2a1c59] ring-1 ring-[#e6ebe3]">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#fff4d6] text-xl">★</span>
            <h3 className="mt-4 text-lg font-bold">Gold &amp; Platinum member</h3>
            <p className="mt-1 text-sm text-muted">A member badge on your cards and profile, plus featured spots, with any paid plan above.</p>
            <p className="mt-4 text-sm font-semibold text-[#8a5a15]">Included in Gold, Platinum and Lifetime</p>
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
      <section className="wrap pb-16 pt-4 text-center text-sm text-muted">
        <p>Payment is confirmed by our team for now: after you choose a plan we send M-Pesa or bank details, and switch your plan on once paid. Online card and M-Pesa checkout through Paystack is coming soon.</p>
      </section>
    </div>
  );
}
