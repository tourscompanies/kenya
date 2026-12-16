import type { Metadata } from "next";
import { PlanSafariWizard } from "@/components/site/plan-safari-wizard";
import { PageHero } from "@/components/site/page-hero";
import { canonicalAlt, siteUrl, niceName } from "@/lib/utils";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Tailor-Made Kenya Safari Planner | Custom Safari Holidays",
  description: "Tell us what kind of Kenya safari you have in mind. Share your destinations, dates, group size and budget, and our team will help you find a suitable operator.",
  alternates: canonicalAlt(`${siteUrl()}/plan-safari`),
};

export default async function PlanSafariPage({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const slug = (await searchParams).company;
  const { data } = typeof slug === "string" && slug.length <= 200 ? await createPublicClient().from("companies").select("name, slug").eq("slug", slug).eq("status", "approved").eq("is_sample", false).maybeSingle() : { data: null };
  const preferred = data ? { name: niceName(data.name), slug: data.slug } : undefined;
  return (
    <>
      <PageHero crumb={[{ href: "/packages", label: "Packages" }, { label: "Plan a safari" }]} title="Let’s plan your safari" text="Tell us what you enjoy, where you want to go and when you hope to travel. Our team will help you find a suitable Kenyan tour company. This is a free enquiry; you will not be charged." />
      <section className="wrap py-8 sm:py-12">
        <PlanSafariWizard preferred={preferred} />
      </section>
    </>
  );
}
