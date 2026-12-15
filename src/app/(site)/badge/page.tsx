import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Copy, Globe, Mail, Phone, Send, Sparkles, Trophy } from "@/lib/icons";
import { PageHero } from "@/components/site/page-hero";
import { BadgeGallery } from "@/components/site/badge-gallery";
import { ContactForm } from "@/components/site/contact-form";
import { JsonLd, webPageLd } from "@/lib/schema";
import { CONTACT_EMAIL, CONTACT_PHONE, canonicalAlt } from "@/lib/utils";

const TITLE = "Website Badges for Tour Companies in Kenya";
const DESCRIPTION = "Free website badges for companies listed on Tour Companies in Kenya: 6 designs in 4 colours for light, dark and coloured websites. Copy the code, add it to your site and get featured for a month.";

export const metadata: Metadata = { title: TITLE, description: DESCRIPTION, alternates: canonicalAlt("/badge"), openGraph: { title: TITLE, description: DESCRIPTION } };

const FAQ: [string, string][] = [
  ["Which badge should I use?", "Pick the design that fits the message (Featured, Listed, Reviews, Top 100, Compact or Round seal), then the colour that stands out on your website: White or Cream on light pages, Dark on dark pages, Teal for a pop of colour. Use “Preview on” to check it against your background."],
  ["Where do I put the code?", "Paste the HTML into a page on your website, usually the footer, home page or about page. On WordPress, use a Custom HTML block or widget. On Wix or Squarespace, use an embed or code block."],
  ["How do I get featured for a month?", "Add any badge to a public page of your website, then send us the request form below with your listing and the page where the badge appears. We check it and feature your company in Featured Partners for one month."],
  ["Can I use the Top 100 badge?", "Use the Top 100 badge only while your company is in one of our Top 100 rankings. Any listed company can use the other badges."],
  ["Does the badge slow my website down?", "No. Each badge is a small image (about 2 KB) served from our site and cached by browsers."],
];

export default function BadgePage() {
  return (
    <>
      <JsonLd data={[webPageLd("WebPage", "/badge", TITLE, DESCRIPTION), { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }]} />
      <PageHero crumb={[{ href: "/partners", label: "Partners" }, { label: "Website badges" }]} title="Website badges for your company" text="Six designs in four colours, made for light, dark and colourful websites. Copy the code, add it to your site and get featured for a month.">
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <a href="#badges" className="inline-flex h-12 items-center gap-2 rounded-full bg-accent-500 px-6 font-bold text-white shadow-[0_12px_26px_-12px_#ef4300] hover:bg-accent-600"><Sparkles className="size-5" /> Choose a badge</a>
          <a href="#request" className="inline-flex h-12 items-center gap-2 rounded-full bg-white/15 px-5 font-bold text-white ring-1 ring-white/30 backdrop-blur hover:bg-white/25"><Send className="size-5" /> Request featured review</a>
        </div>
      </PageHero>

      <section className="wrap section-space pb-0" aria-label="How it works">
        <ol className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Copy, t: "Copy a badge", d: "Pick a design and colour below and copy the HTML." },
            { icon: Globe, t: "Add it to your website", d: "Paste it into your footer, home page or about page." },
            { icon: Trophy, t: "Get featured for a month", d: "Send the request form and we review it within two working days." },
          ].map((s, i) => (
            <li key={s.t} className="flex gap-3 rounded-[22px] bg-white p-4 ring-1 ring-sand-200 sm:p-5">
              <span className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><s.icon className="size-5" /><span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-accent-500 text-[11px] font-extrabold text-white">{i + 1}</span></span>
              <div><h2 className="font-extrabold">{s.t}</h2><p className="text-sm text-muted">{s.d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section id="badges" className="wrap section-space scroll-mt-24" aria-labelledby="badges-title">
        <div className="mb-5">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-accent-600">24 badges</p>
          <h2 id="badges-title" className="mt-1 text-[clamp(26px,3vw,36px)] font-extrabold tracking-tight">Choose your badge</h2>
          <p className="mt-1 text-muted">Filter by design or colour, preview it on your kind of background, then copy the code or download the image.</p>
        </div>
        <BadgeGallery />
      </section>

      <section id="request" className="wrap section-space scroll-mt-24" aria-labelledby="request-title">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="rounded-[28px] bg-[linear-gradient(135deg,#0b7b6c,#053a34)] p-6 text-white sm:p-8">
            <BadgeCheck className="size-9 text-[#9ff0e0]" />
            <h2 id="request-title" className="mt-3 text-[clamp(24px,3vw,32px)] font-extrabold tracking-tight">Request your featured month</h2>
            <p className="mt-2 text-white/85">Once the badge is on your website, send us your listing and the page where it appears. We check that the badge is visible and links to us, then feature your company for one month.</p>
            <ul className="mt-5 space-y-2 text-sm text-white/90">
              <li className="flex gap-2"><ArrowRight className="mt-0.5 size-4 shrink-0" /> Keep the badge visible for the whole month.</li>
              <li className="flex gap-2"><ArrowRight className="mt-0.5 size-4 shrink-0" /> Placement is reviewed; it doesn’t certify licensing or promise search rankings.</li>
              <li className="flex gap-2"><ArrowRight className="mt-0.5 size-4 shrink-0" /> The badge link is marked as sponsored.</li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Featured partner badge review")}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-bold ring-1 ring-white/25 hover:bg-white/25"><Mail className="size-4" /> Email us</a>
              <a href={`tel:${CONTACT_PHONE.replace(/\s+/g, "")}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-bold ring-1 ring-white/25 hover:bg-white/25"><Phone className="size-4" /> {CONTACT_PHONE}</a>
              <Link href="/featured-partners" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-brand-800 hover:bg-brand-50">See featured partners <ArrowRight className="size-4" /></Link>
            </div>
          </div>
          <div className="rounded-[28px] bg-white p-5 ring-1 ring-sand-200 sm:p-7">
            <ContactForm
              topic="partnership"
              subject="Featured partner badge review"
              message={"Company name:\nOur listing on Tour Companies in Kenya:\nPage on our website where the badge appears:\n"}
              submitLabel="Send for review"
              captchaSiteKey={process.env.RECAPTCHA_SITE_KEY?.trim()}
            />
          </div>
        </div>
      </section>

      <section className="wrap section-space" aria-labelledby="faq">
        <div className="mx-auto max-w-3xl">
          <h2 id="faq" className="text-center text-[clamp(24px,3vw,32px)] font-extrabold tracking-tight">Badge questions</h2>
          <div className="mt-6 divide-y divide-sand-200 rounded-[22px] bg-white ring-1 ring-sand-200">
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0} className="group px-5 py-1">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-bold">{q}<span aria-hidden className="text-xl font-light text-brand transition group-open:rotate-45">+</span></summary>
                <p className="pb-4 text-[15px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
