import type { Metadata } from "next";
import { canonicalAlt } from "@/lib/utils";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarDays, Inbox, MapPinned, Search, Store } from "@/lib/icons";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "List Your Tour Company in Kenya",
  description: "Add your tour company, safari operation or travel agency to Tour Companies Kenya. Publish packages and departure dates and receive traveller enquiries by email.",
  alternates: canonicalAlt("/for-businesses"),
};

const steps = [
  [Store, "Create your profile", "Add your company details, services, destinations and tourism licence number."],
  [BadgeCheck, "We review it", "Our team checks your listing before it goes live. Licence details are checked separately."],
  [CalendarDays, "Publish packages", "Add itineraries, inclusions, prices and departure dates with places left."],
  [Inbox, "Receive enquiries", "Travellers contact you directly. Enquiries arrive by email and in your dashboard."],
] as const;

export default function ForBusinessesPage() {
  return (
    <>
      <section className="bg-brand-deep py-16 text-white md:py-20">
        <div className="wrap max-w-[820px] text-center">
          <span className="eyebrow text-white">For tourism businesses</span>
          <h1 className="my-4 text-[clamp(34px,5vw,60px)] font-extrabold">Put your travel business on the map.</h1>
          <p className="mx-auto max-w-[620px] text-[#cfe7e2]">Showcase your company, packages and departure dates to travellers searching for safaris, beach holidays and tours across Kenya.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild variant="accent" size="lg"><Link href="/get-listed">Create your free listing <ArrowRight /></Link></Button>
            <Button asChild variant="white" size="lg"><Link href="/login">Sign in</Link></Button>
          </div>
        </div>
      </section>
      <section className="py-14">
        <div className="wrap grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {steps.map(([Icon, title, text], i) => (
            <div key={title} className="rounded-2xl border border-line bg-white p-6">
              <span className="mb-4 grid size-11 place-items-center rounded-xl bg-brand-mint text-brand"><Icon className="size-5" /></span>
              <p className="text-xs font-bold text-accent">Step {i + 1}</p>
              <h2 className="mb-1.5 mt-1 text-lg font-extrabold">{title}</h2>
              <p className="text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
        <div className="wrap mt-10 grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl bg-cream p-7">
            <Search className="mb-3 size-6 text-brand" />
            <h2 className="text-xl font-extrabold">Found by the right travellers</h2>
            <p className="mt-1.5 text-sm text-muted">Your profile appears in searches by category, town, destination and distance. Search tolerates typos, so travellers still find you when they misspell a name.</p>
          </div>
          <div className="rounded-2xl bg-cream p-7">
            <MapPinned className="mb-3 size-6 text-brand" />
            <h2 className="text-xl font-extrabold">On the map</h2>
            <p className="mt-1.5 text-sm text-muted">Set your exact location and travellers browsing the map or searching “near me” will see your company.</p>
          </div>
        </div>
      </section>
    </>
  );
}
