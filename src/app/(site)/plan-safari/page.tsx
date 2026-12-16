import type { Metadata } from "next";
import { SafariQuest } from "@/components/site/safari-quest";
import { SavannahHero } from "@/components/site/savannah-hero";
import { canonicalAlt, siteUrl, niceName } from "@/lib/utils";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Kenya Safari Planner: Find Your Perfect Safari in 2 Minutes",
  description: "Plan a tailor-made Kenya safari in six quick steps: pick your style, parks, months and budget, collect the Big Five and get your safari match and a sample route. Free.",
  alternates: canonicalAlt(`${siteUrl()}/plan-safari`),
};

export default async function PlanSafariPage({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const slug = (await searchParams).company;
  const { data } = typeof slug === "string" && slug.length <= 200 ? await createPublicClient().from("companies").select("name, slug").eq("slug", slug).eq("status", "approved").eq("is_sample", false).maybeSingle() : { data: null };
  const preferred = data ? { name: niceName(data.name), slug: data.slug } : undefined;
  return (
    <div className="bg-[linear-gradient(180deg,#fdf6ee_0%,#f6f3ee_40%,#eef5f2_100%)]">
      <SavannahHero />
      <section className="wrap relative z-10 -mt-14 pb-16 sm:-mt-16">
        <SafariQuest preferred={preferred} />
        <div className="mx-auto mt-10 grid max-w-6xl gap-3 sm:grid-cols-3">
          {[["🆓", "Free and no obligation", "We never charge travellers to plan or enquire."], ["🇰🇪", "Local Kenyan companies", "Your ideas go to tour companies on the ground."], ["💬", "Real people reply", "Our team reads every safari request."]].map(([e, t, x]) => (
            <div key={t} className="flex gap-3 rounded-[22px] bg-white p-4 ring-1 ring-[#efebe4]"><span className="text-2xl" aria-hidden>{e}</span><div><p className="font-bold">{t}</p><p className="text-sm text-[#737a75]">{x}</p></div></div>
          ))}
        </div>
      </section>
    </div>
  );
}
