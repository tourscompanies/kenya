import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, Users } from "@/lib/icons";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { cn, durationLabel, formatKes, formatRange, seatsLabel, siteUrl } from "@/lib/utils";
import type { BoardDeparture, BoardTrip } from "@/lib/departures";
import { InitialsCover } from "./initials-cover";
import { VerifiedTick } from "./verified-tick";
import { WhatsAppIcon } from "./whatsapp-icon";

const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const dm = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "UTC" });
const mon = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

/** Message for the "Ask on WhatsApp" link: trip, date, price and page link already typed in. */
export function departureWhatsApp(d: BoardDeparture, siteNumber: string | null) {
  const to = d.trip.operator.whatsapp ?? siteNumber;
  if (!to || d.trip.isSample) return null;
  const via = !d.trip.operator.whatsapp;
  const text = [
    via ? `Hello Tour Companies Kenya, I'd like to join this trip with ${d.trip.operator.name}:` : `Hello ${d.trip.operator.name}, I found you on Tour Companies Kenya. I'd like to join this trip:`,
    d.trip.title,
    `Date: ${formatRange(d.start, d.end)}`,
    d.price != null ? `Price: ${formatKes(d.price, d.trip.currency)} per person` : "",
    "Seats needed: ",
    `${siteUrl()}/packages/${d.trip.slug}?dep=${d.id}`,
  ].filter(Boolean).join("\n");
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

function Cover({ trip, children }: { trip: BoardTrip; children?: React.ReactNode }) {
  return (
    <div className="relative isolate aspect-[16/10] overflow-hidden rounded-[20px] bg-brand-800">
      {trip.cover ? <Image src={trip.cover} unoptimized={isPrebuiltImage(trip.cover)} alt={trip.title} fill sizes="(max-width:639px) 100vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.035] motion-reduce:transition-none" /> : <InitialsCover name={trip.title} />}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" />
      {children}
    </div>
  );
}

function Operator({ trip }: { trip: BoardTrip }) {
  return (
    <p className="relative z-[1] flex min-w-0 items-center gap-1.5 text-xs text-muted">
      By <Link href={`/companies/${trip.operator.slug}`} className="truncate font-semibold text-ink hover:underline">{trip.operator.name}</Link>
      {trip.operator.verified && <VerifiedTick size={15} />}
    </p>
  );
}

/** One dated departure: date chip, seats left, price per person, "Book a seat" and a WhatsApp shortcut. */
export function DepartureCard({ d, siteNumber }: { d: BoardDeparture; siteNumber: string | null }) {
  const start = new Date(`${d.start}T00:00:00Z`);
  const sold = d.seatsLeft <= 0;
  const few = !sold && d.seatsLeft <= 3;
  const filled = d.seatsTotal > 0 ? Math.min(100, Math.round(((d.seatsTotal - d.seatsLeft) / d.seatsTotal) * 100)) : 0;
  const href = `/packages/${d.trip.slug}?dep=${d.id}#book`;
  const wa = sold ? null : departureWhatsApp(d, siteNumber);
  return (
    <article className="group relative flex min-w-0 flex-col rounded-[26px] bg-white p-2.5 ring-1 ring-sand-200 transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-28px_#064a4259] motion-reduce:transition-none">
      <Cover trip={d.trip}>
        <span className="absolute left-3 top-3 grid min-w-[58px] place-items-center rounded-2xl bg-white px-2 py-1.5 text-center leading-none text-ink shadow">
          <span className="text-[11px] font-bold uppercase text-accent-600">{day.format(start)}</span>
          <span className="text-[22px] font-extrabold tracking-tight">{dm.format(start)}</span>
          <span className="text-[11px] font-bold uppercase text-muted">{mon.format(start)}</span>
        </span>
        {d.featured && !d.trip.isSample && <span className="absolute right-3 top-3 rounded-full bg-accent-500 px-2.5 py-1 text-xs font-bold text-white">★ Featured</span>}
        {d.trip.isSample && <span className="absolute right-3 top-3 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-accent-dark">Sample offer</span>}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink"><Clock className="size-3.5" />{durationLabel(d.trip.days, d.trip.nights)}</span>
      </Cover>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        {(d.trip.locationName || d.trip.destination) && <p className="mb-2 flex items-center gap-1 text-xs font-semibold text-muted"><MapPin className="size-3.5 text-accent-500" />{d.trip.locationName ?? d.trip.destination}</p>}
        <h3 className="mb-1 text-lg font-extrabold leading-snug tracking-tight text-ink">
          <Link href={href} className="line-clamp-2 after:absolute after:inset-0 after:rounded-[26px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">{d.trip.title}</Link>
        </h3>
        <Operator trip={d.trip} />
        <p className="mt-2 text-sm font-semibold text-ink">{formatRange(d.start, d.end)}</p>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={cn("inline-flex items-center gap-1", sold ? "text-muted" : few ? "text-accent-600" : "text-brand-700")}><Users className="size-3.5" />{seatsLabel(d.seatsLeft)}</span>
            {d.seatsTotal > 0 && <span className="text-muted">{d.seatsTotal - Math.max(0, d.seatsLeft)} of {d.seatsTotal} booked</span>}
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand" aria-hidden><div className={cn("h-full rounded-full", sold ? "bg-[#c9ccc6]" : few ? "bg-accent-500" : "bg-brand-500")} style={{ width: `${filled}%` }} /></div>
        </div>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-dashed border-sand-200 pt-4">
          <div className="min-w-0">
            {d.price != null && <small className="block text-xs text-muted">Per person</small>}
            <strong className="block text-[22px] font-extrabold leading-tight tracking-[-0.035em] text-ink">{formatKes(d.price, d.trip.currency)}</strong>
          </div>
          <div className="relative z-[1] flex items-center gap-2">
            {wa && <a href={wa} target="_blank" rel="noopener" aria-label={`Ask ${d.trip.operator.name} on WhatsApp`} className="grid size-10 place-items-center rounded-full bg-[#25d366] text-white hover:bg-[#1ebe5a]"><WhatsAppIcon className="size-5" /></a>}
            <Link href={href} aria-disabled={sold} className={cn("inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-white", sold ? "pointer-events-none bg-[#b9bdb6]" : "bg-brand-800 hover:bg-brand-900")}>{sold ? "Full" : <>Book a seat <ArrowRight className="size-4" /></>}</Link>
          </div>
        </div>
      </div>
    </article>
  );
}

/** A trip of this type with no dates posted yet: travellers ask the operator for the next date. */
export function UndatedTripCard({ trip }: { trip: BoardTrip }) {
  return (
    <article className="group relative flex min-w-0 gap-3 rounded-[22px] bg-white p-2.5 ring-1 ring-sand-200 transition hover:shadow-[0_20px_40px_-28px_#064a4259]">
      <div className="relative w-28 shrink-0 overflow-hidden rounded-2xl bg-brand-800 sm:w-36">
        {trip.cover ? <Image src={trip.cover} unoptimized={isPrebuiltImage(trip.cover)} alt={trip.title} fill sizes="144px" className="object-cover" /> : <InitialsCover name={trip.title} />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-1 pr-1">
        <h3 className="text-[15px] font-extrabold leading-snug text-ink"><Link href={`/packages/${trip.slug}#book`} className="line-clamp-2 after:absolute after:inset-0 after:rounded-[22px]">{trip.title}</Link></h3>
        <Operator trip={trip} />
        <p className="mt-1 text-xs text-muted">{durationLabel(trip.days, trip.nights)}{trip.locationName ? ` · ${trip.locationName}` : ""}</p>
        <p className="mt-auto flex items-center justify-between gap-2 pt-2 text-sm"><strong className="font-extrabold text-ink">{formatKes(trip.priceFrom, trip.currency)}</strong><span className="text-xs font-bold text-brand-700">Ask for dates →</span></p>
      </div>
    </article>
  );
}
