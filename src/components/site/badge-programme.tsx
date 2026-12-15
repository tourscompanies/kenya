import Link from "next/link";
import { BadgeCopy } from "@/components/site/badge-copy";
import { CONTACT_EMAIL, CONTACT_PHONE, siteUrl } from "@/lib/utils";



export default function BadgePage() {
  const subject = encodeURIComponent("Request featured partner badge review");
  const body = encodeURIComponent("Company name:\nCompany listing URL:\nPublic page where the badge appears:\n");
  return <main className="wrap mx-auto max-w-4xl space-y-6 py-12">
    <div className="rounded-3xl bg-[#075e53] p-7 text-white md:p-10">
      <p className="text-sm font-bold uppercase tracking-widest text-[#bce9d6]">Partner programme</p>
      <h1 className="mt-2 text-3xl font-extrabold md:text-5xl">Get featured for one month</h1>
      <p className="mt-3 max-w-xl text-white/90">Display our partner badge on your business website and request a review for featured placement.</p>
    </div>
    <section className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-line">
      <h2 className="text-2xl font-extrabold">Your website badge</h2>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/tour-kenya-partner-badge.svg" alt="Featured on Tour Companies in Kenya" width={280} height={76} />
      <BadgeCopy />
    </section>
    <section className="space-y-4 rounded-3xl bg-white p-6 ring-1 ring-line">
      <h2 className="text-2xl font-extrabold">How it works</h2>
      <ol className="list-decimal space-y-2 pl-5">
        <li>Copy the HTML and add it to a public page on your company website.</li>
        <li>Send us your company listing and the page URL where the badge appears.</li>
        <li>Our team checks the badge and approves your listing. Your company then appears in Featured Partners for one month.</li>
      </ol>
      <p className="text-sm text-muted">Placement is subject to review. The badge must remain visible during the month. This is a promotional partnership and does not certify licensing or guarantee search rankings. The supplied link is marked as sponsored.</p>
      <div className="flex flex-wrap gap-3">
        <a href={`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`} className="rounded-xl bg-brand px-5 py-3 font-bold text-white">Request review by email</a>
        <a href={`tel:${CONTACT_PHONE}`} className="rounded-xl border border-line px-5 py-3 font-bold">Call {CONTACT_PHONE}</a>
        <Link href="/featured-partners" className="rounded-xl border border-line px-5 py-3 font-bold">Featured partners</Link>
      </div>
    </section>
  </main>;
}
