import Link from "next/link";
import { ArrowRight, Compass, Globe, MapPin, MessageSquare, Repeat, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchForm } from "@/components/site/search-form";
import { CompanyCard } from "@/components/site/company-card";
import { PackageCard } from "@/components/site/package-card";
import { CategoryIcon } from "@/components/site/icons";
import { createClient } from "@/lib/supabase/server";
import { getCategories, getLocations } from "@/lib/queries";
import type { CompanyResult, PackageResult } from "@/lib/types";

const destinations = [
  { slug: "maasai-mara", name: "Maasai Mara", kicker: "Wildlife & safari", text: "Open plains & extraordinary wildlife", img: "https://images.unsplash.com/photo-1745526220488-6d7b179ac084?auto=format&fit=crop&w=1100&q=80" },
  { slug: "amboseli", name: "Amboseli", kicker: "Nature & adventure", text: "Elephants & mountain views", img: "https://images.unsplash.com/photo-1791714703346-c06e7e5adb82?auto=format&fit=crop&w=900&q=80" },
  { slug: "diani", name: "Diani Beach", kicker: "Sun, sand & sea", text: "Escape to the Kenyan coast", img: "https://images.unsplash.com/photo-1691161510065-298039a5b51b?auto=format&fit=crop&w=900&q=80" },
];

const faqs = [
  ["How do I check whether a tour company is licensed?", "Ask the provider for its current tourism licence and confirm its details through the Tourism Regulatory Authority. A directory listing alone is not proof of licensing."],
  ["What is the difference between a tour operator and a travel agency?", "A tour operator typically creates and runs travel itineraries, while a travel agency helps arrange or sell travel services, including accommodation and flights. Some businesses offer both."],
  ["What should I compare before booking a safari?", "Compare the itinerary, accommodation, transport, park fees, meals, cancellation terms and the total quoted price. Ask which items are excluded."],
  ["Can I request a customised itinerary?", "Many operators offer tailor-made trips. Share your preferred destination, duration, group size and interests to help them prepare a suitable proposal."],
];

export default async function HomePage() {
  const supabase = await createClient();
  const [categories, locations, companiesRes, packagesRes] = await Promise.all([
    getCategories(),
    getLocations(),
    supabase.rpc("search_companies", { lim: 6 }),
    supabase.rpc("search_packages", { lim: 3 }),
  ]);
  const companies = (companiesRes.data ?? []) as CompanyResult[];
  const packages = (packagesRes.data ?? []) as PackageResult[];
  const iconFor = (slug: string | null) => categories.find((c) => c.slug === slug)?.icon;
  const hasSamples = companies.some((c) => c.is_sample) || packages.some((p) => p.is_sample);

  return (
    <>
      <section
        aria-labelledby="hero-title"
        className="relative isolate flex min-h-[460px] items-center bg-[#415747] bg-cover bg-[center_56%] text-white md:min-h-[540px]"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1791718499505-de8dadeff884?auto=format&fit=crop&w=2000&q=82')" }}
      >
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(9,31,23,.94)_0%,rgba(14,36,26,.78)_38%,rgba(12,35,25,.24)_75%,rgba(12,35,25,.13)),linear-gradient(0deg,#102c23a0,transparent_45%)]" />
        <div className="wrap relative pb-[100px] pt-12 md:pb-[106px] md:pt-16">
          <span className="eyebrow text-white before:h-px before:w-6 before:bg-accent before:content-['']">Your gateway to extraordinary Kenya</span>
          <h1 id="hero-title" className="my-5 max-w-[880px] text-[clamp(40px,5.3vw,77px)] font-extrabold leading-[1.04]">
            Find the right tour
            <br />
            company. <em className="font-semibold italic text-white">Explore Kenya.</em>
          </h1>
          <p className="max-w-[590px] text-[15px] leading-[1.7] text-[#e0e8df] md:text-[17px]">
            Discover safari operators, travel agencies and local tour specialists. Compare your options and find a travel partner for your next unforgettable journey.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#eff3e9] md:text-[13px]">
            <span className="flex items-center gap-1.5"><Compass className="size-4" /> Local travel expertise</span>
            <span className="flex items-center gap-1.5"><Repeat className="size-4" /> Compare companies</span>
            <span className="flex items-center gap-1.5"><MessageSquare className="size-4" /> Request travel quotes</span>
          </div>
          <div className="absolute bottom-10 right-0 hidden items-center gap-2 text-xs md:flex">
            <MapPin className="size-4" /> Maasai Mara, Kenya
          </div>
        </div>
      </section>

      <div className="wrap relative z-[5] -mt-[63px]">
        <SearchForm categories={categories} locations={locations} />
        <div className="grid grid-cols-2 gap-4 border-b border-line py-6 lg:grid-cols-4">
          {[
            [ShieldCheck, "Licence information", "Check before booking"],
            [Globe, "Across Kenya", "Explore by town or county"],
            [Repeat, "Easy comparison", "Find the right fit"],
            [MessageSquare, "Direct enquiries", "Connect with travel providers"],
          ].map(([Icon, t, s]) => {
            const I = Icon as typeof ShieldCheck;
            return (
              <div key={t as string} className="flex items-center gap-3 lg:justify-center">
                <I className="size-[26px] text-brand" />
                <span>
                  <strong className="block text-[13px]">{t as string}</strong>
                  <small className="hidden text-[11px] text-muted sm:block">{s as string}</small>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <section className="py-12 md:py-14" id="categories">
        <div className="wrap">
          <SectionHeading eyebrow="Find your travel style" title="Explore by category" text="Whatever your journey looks like, start with the right travel specialist." link={{ href: "/companies", label: "Browse all companies" }} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/companies?cat=${c.slug}`}
                className="flex min-h-[130px] flex-col items-start rounded-xl border border-line bg-white px-4 py-5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-soft md:min-h-[150px]"
              >
                <span className="mb-3.5 grid size-[43px] place-items-center rounded-[11px] bg-[#eaf0e8] text-brand">
                  <CategoryIcon name={c.icon} className="size-6" />
                </span>
                <strong className="text-sm">{c.name}</strong>
                <small className="mt-1 text-[11px] text-muted">{c.description}</small>
                <span className="mt-auto self-end text-lg text-[#7d917f]">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-[#e3e7de] bg-[#f0f2eb] py-12 md:py-[70px]" id="companies">
        <div className="wrap">
          <SectionHeading eyebrow="The directory" title="Explore tour companies in Kenya" text="Discover travel specialists by location, service and the type of trip you want to take." link={{ href: "/companies", label: "View all companies" }} />
          <div className="grid gap-[18px] md:grid-cols-2 xl:grid-cols-3">
            {companies.map((c) => (
              <CompanyCard key={c.id} c={c} icon={iconFor(c.category_slug)} />
            ))}
          </div>
          {hasSamples && <p className="mt-3.5 text-[11px] text-[#6d796e]">Listings marked “Sample” are fictional examples, not licensed or verified businesses.</p>}
        </div>
      </section>

      <section className="border-b border-line bg-white py-12 md:py-[70px]" id="packages">
        <div className="wrap">
          <SectionHeading eyebrow="Find your next adventure" title="Explore travel packages in Kenya" text="Browse itineraries from different tour companies and travel agencies. Compare destinations, prices and inclusions before making an enquiry." link={{ href: "/packages", label: "View all packages" }} />
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {packages.map((p) => (
              <PackageCard key={p.id} p={p} />
            ))}
          </div>
          <div className="mt-7 text-center">
            <Button asChild variant="accent">
              <Link href="/packages">Browse all travel packages <ArrowRight /></Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-[70px]" id="destinations">
        <div className="wrap">
          <SectionHeading eyebrow="From the savanna to the sea" title="Where will Kenya take you?" text="Find local operators who specialise in the places you want to explore." link={{ href: "/companies?cat=safari-operators", label: "Explore safari operators" }} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1.28fr_1fr_1fr]">
            {destinations.map((d, i) => (
              <Link
                key={d.slug}
                href={`/packages?loc=${d.slug}`}
                className={`relative isolate flex min-h-[220px] items-end overflow-hidden rounded-[14px] bg-[#50664c] bg-cover bg-center p-4 text-white hover:outline-3 hover:outline-offset-2 hover:outline-accent md:min-h-[292px] md:p-6 ${i === 0 ? "sm:col-span-2 lg:col-span-1" : ""}`}
                style={{ backgroundImage: `url('${d.img}')` }}
              >
                <span className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,#10291fdf_0%,#152a2220_75%)]" />
                <span>
                  <small className="block text-[10px] font-extrabold uppercase tracking-[0.13em]">{d.kicker}</small>
                  <span className="my-1.5 block text-[22px] font-extrabold md:text-[26px]">{d.name}</span>
                  <span className="block text-[13px] text-[#e9eee7]">{d.text}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-12 md:pb-14">
        <div className="wrap">
          <SectionHeading eyebrow="Find local expertise" title="Browse companies by location" />
          <div className="flex flex-wrap gap-2.5">
            {locations.filter((l) => l.kind === "town").map((l) => (
              <Link key={l.slug} href={`/companies?loc=${l.slug}`} className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-[13px] font-semibold text-[#3d5748] hover:bg-brand-mint">
                <MapPin className="size-4" /> {l.name} →
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-12 md:pb-14" id="quote">
        <div className="wrap">
          <div className="relative grid items-center gap-8 overflow-hidden rounded-[20px] bg-brand p-7 text-white md:p-11 lg:grid-cols-[1.2fr_.8fr]">
            <div>
              <span className="eyebrow text-white">One trip. More options.</span>
              <h2 className="my-3 text-[clamp(30px,3.3vw,46px)] font-extrabold">Not sure which company to choose?</h2>
              <p className="mb-6 max-w-[540px] text-[#d4e2d6]">Browse packages from different companies side by side, then send an enquiry straight to the operators that fit your trip.</p>
              <Button asChild variant="accent">
                <Link href="/packages">Plan my trip <ArrowRight /></Link>
              </Button>
            </div>
            <div className="relative z-[1] rounded-[13px] border border-white/10 bg-white/5 p-5">
              {[["01", "Describe your trip", "Choose a destination and travel style."], ["02", "Find relevant providers", "Match your needs with travel specialists."], ["03", "Compare your options", "Choose an itinerary that suits you."]].map(([n, t, s], i) => (
                <div key={n} className={`flex items-center gap-3 py-3 ${i ? "border-t border-white/10" : ""}`}>
                  <b className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-[13px]">{n}</b>
                  <span>
                    <strong className="block text-sm">{t}</strong>
                    <small className="text-xs text-[#c1d3c4]">{s}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="pb-12 md:pb-14" id="guide">
        <div className="wrap grid gap-4 lg:grid-cols-[.8fr_1.2fr] lg:gap-12">
          <div>
            <span className="eyebrow">Before you book</span>
            <h2 className="mb-3.5 mt-2 text-[37px] font-extrabold">Travel with confidence</h2>
            <p className="text-muted">Make informed decisions about your tour operator, travel agency and holiday package.</p>
            <a className="mt-4 inline-flex text-[13px] font-extrabold text-brand hover:underline" href="https://www.tra.go.ke/" target="_blank" rel="noopener">
              Visit the Tourism Regulatory Authority ↗
            </a>
          </div>
          <div>
            {faqs.map(([q, a], i) => (
              <details key={q} open={i === 0} className="group border-b border-line py-4">
                <summary className="flex cursor-pointer list-none justify-between gap-4 font-bold after:text-xl after:leading-none after:text-[#65836c] after:content-['+'] group-open:after:content-['−']">{q}</summary>
                <p className="mt-2.5 text-sm text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-4" id="business">
        <div className="wrap flex flex-col items-start justify-between gap-6 rounded-[14px] border border-[#f1d0d2] bg-accent-soft p-6 md:flex-row md:items-center md:p-9">
          <div>
            <span className="eyebrow">For tourism businesses</span>
            <h2 className="mb-2 mt-1.5 text-[29px] font-extrabold">Put your travel business on the map.</h2>
            <p className="max-w-[700px] text-[#665e50]">Showcase your services, packages and departure dates to travellers searching for their next Kenyan adventure, and receive their enquiries by email.</p>
          </div>
          <Button asChild>
            <Link href="/signup">Add your business <ArrowRight /></Link>
          </Button>
        </div>
      </section>
    </>
  );
}

function SectionHeading({ eyebrow, title, text, link }: { eyebrow: string; title: string; text?: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-col items-start justify-between gap-3 md:flex-row md:items-end md:gap-5">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="mt-2 text-[clamp(29px,3.1vw,43px)] font-extrabold">{title}</h2>
        {text && <p className="mt-2 max-w-[680px] text-muted">{text}</p>}
      </div>
      {link && (
        <Link href={link.href} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-extrabold text-brand hover:underline">
          {link.label} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}
