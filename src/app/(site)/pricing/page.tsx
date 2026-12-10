import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { PricingPlans } from "./plans";
import { getViewer } from "@/lib/viewer";
import { createClient } from "@/lib/supabase/server";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Pricing: Get Featured on Tour Companies in Kenya",
  description: "Plans for tour companies, hotels, car hire and travel agencies in Kenya: get featured on the homepage and county pages, rank higher and capture more enquiries.",
  alternates: { canonical: "/pricing" },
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
      <section className="wrap pb-16 pt-4 text-center text-sm text-muted">
        <p>Payment is confirmed by our team for now: after you choose a plan we send M-Pesa or bank details, and switch your plan on once paid. Online card and M-Pesa checkout through Paystack is coming soon.</p>
      </section>
    </div>
  );
}
