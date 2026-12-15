import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Download, FileDown, Images, Lock, MapPinned, Palette, Route, Sparkles, UtensilsCrossed } from "@/lib/icons";
import { PageHero } from "@/components/site/page-hero";
import { BuilderLoader } from "@/components/builder/builder-loader";
import { JsonLd, abs, webPageLd } from "@/lib/schema";
import { canonicalAlt } from "@/lib/utils";

const PATH = "/itinerary-builder";
const TITLE = "Free Safari Itinerary Builder: Plan a Kenya Trip & Download a PDF";
const DESCRIPTION =
  "Build a beautiful day-by-day Kenya safari itinerary in minutes. Add days, stays, meals and photos, see your route on a map of Kenya, pick from 10 designs and download a free PDF. No sign-up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: canonicalAlt(PATH),
  keywords: ["itinerary builder", "safari itinerary builder", "Kenya itinerary planner", "free itinerary template", "travel itinerary PDF", "tour itinerary maker", "Kenya safari planner"],
  openGraph: { title: TITLE, description: DESCRIPTION, url: abs(PATH), type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

const FAQ: [string, string][] = [
  ["Is the itinerary builder free?", "Yes. You can build as many itineraries as you like and download each one as a PDF at no cost. You don’t need an account."],
  ["How do I download my itinerary as a PDF?", "Press “Download PDF”. Your browser’s print window opens: choose “Save as PDF” as the printer and keep “Background graphics” on for full colour. The itinerary is laid out on A4 pages with no blank space."],
  ["Are my photos uploaded or saved?", "No. Photos are read on your own device and never uploaded to our servers. Nothing you type is saved either, so closing or reloading the page starts a fresh itinerary. Download your PDF before you leave."],
  ["Can I show my route on a map?", "Yes. Name places in your day titles, such as “Nairobi to Nanyuki”, and the stops appear as numbered pins on a map of Kenya. You can also list the stops yourself in the design step."],
  ["Can tour companies use it for clients?", "Yes. Add your company name, phone, WhatsApp, email and website, choose your brand colours and write the traveller’s name under “Prepared for”. Companies listed on Tour Companies in Kenya can also attach a designed itinerary to each package."],
  ["How many days can an itinerary have?", "Up to 30 days, each with a title, what happens, where you stay overnight and which meals are included."],
];

const FEATURES = [
  { icon: CalendarDays, title: "Day-by-day plan", text: "Add, copy, move and remove days, with overnight stays and meals for each." },
  { icon: MapPinned, title: "Route on a map of Kenya", text: "Nairobi, Nanyuki, Samburu, the Mara, the coast and 60+ more places, pinned in order." },
  { icon: Palette, title: "10 designs, your colours", text: "Safari Classic, Travel Planner, Luxury and more, in our colours or your own brand colours." },
  { icon: Images, title: "Your photos, your choice", text: "Pick the cover, the feature photo and a photo for every day. Photos stay on your device." },
  { icon: UtensilsCrossed, title: "Inclusions & extras", text: "Tick what the price includes, add your own “not included” items and handy notes." },
  { icon: FileDown, title: "Free A4 PDF", text: "Edge-to-edge pages that fit neatly, ready to email, print or send on WhatsApp." },
];

export default function ItineraryBuilderPage() {
  return (
    <>
      <JsonLd data={[
        webPageLd("WebPage", PATH, TITLE, DESCRIPTION),
        {
          "@type": "WebApplication",
          name: "Kenya Safari Itinerary Builder",
          url: abs(PATH),
          applicationCategory: "TravelApplication",
          operatingSystem: "Any (web browser)",
          browserRequirements: "Requires JavaScript",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "KES" },
          featureList: FEATURES.map((f) => f.title),
          inLanguage: "en-KE",
        },
        {
          "@type": "HowTo",
          name: "How to make a safari itinerary PDF",
          totalTime: "PT10M",
          step: [
            { "@type": "HowToStep", name: "Add the trip basics", text: "Enter the trip title, destination, number of days and an optional price." },
            { "@type": "HowToStep", name: "Plan each day", text: "Add a title, what happens, the overnight stay and meals for every day." },
            { "@type": "HowToStep", name: "Add photos and choose a design", text: "Add photos, pick one of 10 designs and your colours, and check the route on the map." },
            { "@type": "HowToStep", name: "Download the PDF", text: "Press Download PDF and choose Save as PDF in the print window." },
          ],
        },
        { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      ]} />
      {/* Hides the site's bottom bar on phones: the builder has its own Preview / Download bar */}
      <span data-bottom-cta hidden />

      <PageHero crumb={[{ label: "Itinerary builder" }]} title="Free safari itinerary builder" text="Plan a Kenya trip day by day, add your photos, see the route on a map and download a beautiful PDF. No sign-up, nothing saved.">
        <div className="mt-6 flex flex-wrap gap-2">
          <a href="#builder" className="inline-flex h-12 items-center gap-2 rounded-full bg-accent-500 px-6 font-bold text-white shadow-[0_12px_26px_-12px_#ef4300] hover:bg-accent-600"><Sparkles className="size-5" /> Start building</a>
          <Link href="/itineraries" className="inline-flex h-12 items-center gap-2 rounded-full bg-white/15 px-5 font-bold text-white ring-1 ring-white/30 backdrop-blur hover:bg-white/25"><Route className="size-5" /> Browse itineraries</Link>
        </div>
        <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold text-white/90">
          <li className="flex items-center gap-1.5"><Download className="size-4" /> Free PDF download</li>
          <li className="flex items-center gap-1.5"><Lock className="size-4" /> Photos stay on your device</li>
          <li className="flex items-center gap-1.5"><Palette className="size-4" /> 10 designs</li>
        </ul>
      </PageHero>

      <section className="wrap section-space pb-6" aria-label="Itinerary builder">
        <BuilderLoader />
      </section>

      <section className="wrap section-space" aria-labelledby="features">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-accent-600">Everything in one place</p>
          <h2 id="features" className="mt-2 text-[clamp(26px,3vw,38px)] font-extrabold tracking-tight">A trip planner made for Kenya safaris</h2>
          <p className="mt-3 text-muted">Whether you’re planning a family safari, a honeymoon at the coast or a quote for a client, the builder turns your plan into a polished itinerary you can share.</p>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="rounded-[22px] bg-white p-4 ring-1 ring-sand-200 sm:p-6">
              <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-700"><f.icon className="size-5" /></span>
              <h3 className="mt-3 font-extrabold leading-snug sm:text-lg">{f.title}</h3>
              <p className="mt-1 text-sm text-muted">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap section-space" aria-labelledby="how">
        <div className="grid gap-6 rounded-[28px] bg-[linear-gradient(135deg,#0b7b6c,#053a34)] p-6 text-white sm:p-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
          <div>
            <h2 id="how" className="text-[clamp(24px,3vw,34px)] font-extrabold tracking-tight">How to make a safari itinerary PDF</h2>
            <p className="mt-3 text-white/80">It takes about ten minutes. Use “Fill with an example” to see a finished trip first.</p>
            <a href="#builder" className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-bold text-brand-800 hover:bg-brand-50">Start now <ArrowRight className="size-4" /></a>
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {["Add the trip basics: title, destination, days and price.", "Plan each day, with stays and meals.", "Add photos, pick a design and your colours.", "Press Download PDF and save it."].map((t, i) => (
              <li key={t} className="flex gap-3 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-500 font-extrabold">{i + 1}</span>
                <span className="text-[15px] font-semibold leading-snug">{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap section-space" aria-labelledby="faq">
        <div className="mx-auto max-w-3xl">
          <h2 id="faq" className="text-center text-[clamp(24px,3vw,34px)] font-extrabold tracking-tight">Itinerary builder questions</h2>
          <div className="mt-6 divide-y divide-sand-200 rounded-[22px] bg-white ring-1 ring-sand-200">
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0} className="group px-5 py-1">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-bold">{q}<span aria-hidden className="text-xl font-light text-brand transition group-open:rotate-45">+</span></summary>
                <p className="pb-4 text-[15px] leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-muted">
            Prefer a ready-made trip? <Link href="/itineraries" className="font-bold text-brand-700 underline">Browse itineraries</Link>, compare <Link href="/packages" className="font-bold text-brand-700 underline">safari packages</Link> or find <Link href="/companies" className="font-bold text-brand-700 underline">tour companies in Kenya</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
