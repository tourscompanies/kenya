import type { Metadata } from "next";
import { PlanSafariWizard } from "@/components/site/plan-safari-wizard";
import { PageHero } from "@/components/site/page-hero";
import { canonicalAlt, siteUrl } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Plan a Safari in Kenya | Get a Tailored Travel Plan",
  description: "Tell us what kind of Kenya safari you have in mind. Share your destinations, dates, group size and budget, and our team will help you find a suitable operator.",
  alternates: canonicalAlt(`${siteUrl()}/plan-safari`),
};

export default function PlanSafariPage() {
  return (
    <>
      <PageHero crumb={[{ href: "/packages", label: "Packages" }, { label: "Plan a safari" }]} title="Let’s plan your safari" text="Tell us what you enjoy, where you want to go and when you hope to travel. Our team will help you find a suitable Kenyan tour company. This is a free enquiry; you will not be charged." />
      <section className="wrap py-8 sm:py-12">
        <PlanSafariWizard />
      </section>
    </>
  );
}
