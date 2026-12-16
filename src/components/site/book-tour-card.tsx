"use client";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Check, CheckCircle2, ChevronLeft, ChevronRight, Minus, Plus } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WhatsAppIcon } from "./whatsapp-icon";
import { enquirySchema, type EnquiryInput } from "@/lib/validation";
import { submitEnquiry } from "@/app/actions/enquiry";
import type { Departure, Extra } from "@/lib/types";
import Image from "next/image";
import Link from "next/link";
import { cn, formatKes, formatRange, seatsLabel } from "@/lib/utils";

type Props = {
  packageId: string; title: string; url: string; companyId: string; companyName: string; isSample: boolean;
  whatsapp: string | null; siteWhatsapp?: string | null; currency: string; adultPrice: number | null; youthPrice: number | null; childPrice: number | null;
  minAge: number | null; groupSizeMax: number | null; extras: Extra[]; departures: Departure[]; initialDeparture?: string;
  coverUrl?: string | null; destination?: string | null; duration?: string; days?: number;
  operator?: { name: string; slug: string; tagline: string | null; logo: string | null };
};

function Counter({ label, hint, price, value, onChange, min = 0, max }: { label: string; hint: string; price: string; value: number; onChange: (n: number) => void; min?: number; max: number }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5">
      <div>
        <p className="text-sm font-bold">{label} <span className="font-normal text-muted">{hint}</span></p>
        <p className="text-xs text-muted">{price}</p>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="grid size-9 place-items-center rounded-full bg-white text-brand-700 ring-1 ring-sand-200 transition hover:ring-brand-400 disabled:opacity-30" aria-label={`Fewer ${label.toLowerCase()}`}><Minus className="size-3.5" /></button>
        <span className="w-5 text-center font-bold" aria-live="polite">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="grid size-9 place-items-center rounded-full bg-white text-brand-700 ring-1 ring-sand-200 transition hover:ring-brand-400 disabled:opacity-30" aria-label={`More ${label.toLowerCase()}`}><Plus className="size-3.5" /></button>
      </div>
    </div>
  );
}

export function BookTourCard(p: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = useMemo(() => p.departures.filter((d) => d.start_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date)), [p.departures, today]);
  const firstOpen = upcoming.find((d) => d.id === p.initialDeparture && d.seats_left > 0) ?? upcoming.find((d) => d.seats_left > 0);
  const [depId, setDepId] = useState(firstOpen?.id ?? "");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const initial = new Date(`${firstOpen?.start_date ?? today}T12:00:00`);
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });
  const [date, setDate] = useState("");
  const [adults, setAdults] = useState(Math.max(1, Math.min(2, firstOpen?.seats_left ?? 50, p.groupSizeMax ?? 50)));
  const [youths, setYouths] = useState(0);
  const [children, setChildren] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [step, setStep] = useState<"tickets" | "details" | "done">("tickets");
  function changeStep(next: "tickets" | "details") {
    setStep(next);
    document.getElementById("book")?.scrollIntoView({ block: "start", behavior: "auto" });
  }
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentWa, setSentWa] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const dep = upcoming.find((d) => d.id === depId);
  const monthStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
  const firstWeekday = (monthStart.getDay() + 6) % 7;
  const calendarCells = Array.from({ length: Math.ceil((firstWeekday + daysInMonth) / 7) * 7 }, (_, i) => i < firstWeekday || i >= firstWeekday + daysInMonth ? null : i - firstWeekday + 1);
  const departuresByDate = new Map<string, Departure>();
  for (const d of upcoming) { const previous = departuresByDate.get(d.start_date); if (!previous || d.id === depId || (previous.id !== depId && previous.seats_left <= 0 && d.seats_left > 0)) departuresByDate.set(d.start_date, d); }
  const adultPrice = dep?.price ?? p.adultPrice;
  const youthPrice = p.youthPrice ?? adultPrice;
  const childPrice = p.childPrice ?? adultPrice;
  const people = adults + youths + children;
  const cap = Math.max(1, Math.min(dep ? dep.seats_left : 50, p.groupSizeMax ?? 50));
  const extrasTotal = p.extras.filter((e) => chosen.includes(e.name)).reduce((s, e) => s + e.price * (e.per === "booking" ? 1 : people), 0);
  const total = adultPrice != null ? adults * adultPrice + youths * (youthPrice ?? 0) + children * (childPrice ?? 0) + extrasTotal : null;
  // Flexible trips: the traveller picks any start day and the whole trip is highlighted.
  const tripDays = Math.max(1, p.days ?? 1);
  const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const flexEnd = date ? addDays(date, tripDays - 1) : "";
  const thisMonth = new Date(`${today}T12:00:00`);
  const atFirstMonth = !upcoming.length && calendarMonth.getFullYear() * 12 + calendarMonth.getMonth() <= thisMonth.getFullYear() * 12 + thisMonth.getMonth();
  const dateText = dep ? formatRange(dep.start_date, dep.end_date) : date ? formatRange(date, flexEnd) : "Choose a start date";
  const ready = !p.isSample && people > 0 && people <= cap && (upcoming.length ? !!dep && dep.seats_left >= people : !!date);

  const operatorName = p.companyName.split(" —")[0];
  // Bookings finish on WhatsApp: the operator's own number, or the site's number when they have none.
  const waNum = p.isSample ? null : p.whatsapp ?? p.siteWhatsapp ?? null;
  const viaSite = !p.whatsapp;
  const summary = [
    viaSite ? `Hello Tour Companies Kenya, I'd like to book with ${operatorName}: ${p.title}` : `Hello ${operatorName}, I found you on Tour Companies Kenya. I'd like to book: ${p.title}`,
    `Date: ${dateText}`,
    `Travellers: ${adults} adult${adults === 1 ? "" : "s"}${youths ? `, ${youths} youth` : ""}${children ? `, ${children} child${children === 1 ? "" : "ren"}` : ""}`,
    chosen.length ? `Extras: ${chosen.join(", ")}` : "",
    total != null ? `Estimated total: ${formatKes(total, p.currency)}` : "",
    p.url,
  ].filter(Boolean).join("\n");
  const wa = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(summary)}` : null;
  const bookingMessage = (v: { name?: string; phone?: string; email?: string; message?: string }) =>
    [summary, "", v.name && `Name: ${v.name}`, v.phone && `Phone: ${v.phone}`, v.email && `Email: ${v.email}`, v.message && `Notes: ${v.message}`].filter((x): x is string => typeof x === "string").join("\n").replace(/\n{3,}/g, "\n\n");

  const { register, handleSubmit, formState: { errors } } = useForm<EnquiryInput>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { companyId: p.companyId, packageId: p.packageId, name: "", email: "", phone: "", travellers: 1, message: "", website: "" },
  });

  const stepIndex = step === "tickets" ? 0 : step === "details" ? 1 : 2;
  const priceLine = (n: number, price: number | null | undefined) => (price != null ? `${n} × ${formatKes(price, p.currency)}` : String(n));

  return (
    <div id="book" className="scroll-mt-40">
      <nav aria-label="Booking progress" className="mb-5 flex flex-wrap items-center gap-2 text-sm font-bold">
        {["Dates", "Your details", "Request sent"].map((label, i) => (
          <span key={label} aria-current={stepIndex === i ? "step" : undefined} className={cn("inline-flex items-center gap-2 rounded-full py-2 pl-2 pr-4", stepIndex === i ? "bg-brand-900 text-white" : stepIndex > i ? "bg-brand-100 text-brand-800" : "bg-white text-muted ring-1 ring-sand-200")}>
            <span className={cn("grid size-6 place-items-center rounded-full text-xs", stepIndex === i ? "bg-white text-brand-900" : stepIndex > i ? "bg-brand-600 text-white" : "bg-sand text-ink")}>{stepIndex > i ? <Check className="size-3.5" /> : i + 1}</span>{label}
          </span>
        ))}
      </nav>
      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
      <div className="min-w-0 rounded-[28px] bg-white ring-1 ring-sand-200">
      {step === "done" ? (
        <div className="p-8 text-center sm:p-12" role="status">
          <span className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-brand-100 text-brand-700"><CheckCircle2 className="size-8" /></span>
          <p className="text-2xl font-extrabold tracking-tight">{sentWa ? "Finish your booking on WhatsApp" : "Booking request sent"}</p>
          <p className="mx-auto mt-2 max-w-md text-muted">{sentWa ? `Your booking details are already typed into WhatsApp. Press send so ${viaSite ? "our team" : operatorName} can confirm your seat. Nothing has been charged.` : `${p.companyName} will confirm availability and send payment details to your email. Nothing has been charged.`}</p>
          {sentWa && <a href={sentWa} target="_blank" rel="noopener" className="mx-auto mt-6 inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#25d366] px-6 text-[15px] font-bold text-white hover:bg-[#1ebe5a]"><WhatsAppIcon className="size-5" /> Open WhatsApp again</a>}
        </div>
      ) : step === "tickets" ? (
        <div className="p-5 sm:p-8">
          <StepTitle n={1} title={upcoming.length ? "Choose your departure" : "Pick your start date"} text={upcoming.length ? "Dates with a dot have places left. Sold-out dates are greyed out." : `This trip runs on dates you choose. Tap a day to start your ${tripDays}-day trip.`} />
            <div className="mt-5">
              <div className="rounded-[22px] bg-sand p-3 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <button type="button" disabled={atFirstMonth} onClick={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} aria-label="Previous month" className="grid size-10 place-items-center rounded-full bg-white text-ink ring-1 ring-sand-200 hover:ring-brand-400 disabled:opacity-40"><ChevronLeft className="size-4" /></button>
                  <p className="font-extrabold text-ink">{calendarMonth.toLocaleDateString("en-KE", { month: "long", year: "numeric" })}</p>
                  <button type="button" onClick={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} aria-label="Next month" className="grid size-10 place-items-center rounded-full bg-white text-ink ring-1 ring-sand-200 hover:ring-brand-400"><ChevronRight className="size-4" /></button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day} className="pb-2 text-xs font-semibold text-muted">{day}</span>)}
                  {calendarCells.map((day, i) => {
                    if (!day) return <span key={`blank-${i}`} aria-hidden className="h-12 sm:h-14" />;
                    const iso = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                    if (!upcoming.length) {
                      const past = iso < today;
                      const start = iso === date, end = iso === flexEnd, inTrip = !!date && iso > date && iso < flexEnd;
                      return (
                        <button key={iso} type="button" disabled={past} onClick={() => setDate(iso)} aria-pressed={start}
                          aria-label={past ? iso : `Start on ${new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`}
                          className={cn("relative flex h-12 items-center justify-center text-sm transition sm:h-14",
                            start || end ? "z-[1] rounded-xl bg-brand-800 font-bold text-white shadow-[0_8px_18px_-8px_#064a42]" : inTrip ? "bg-brand-100 font-semibold text-brand-900" : past ? "cursor-not-allowed rounded-xl text-[#c3c7c1]" : "rounded-xl font-semibold text-ink hover:bg-white")}>
                          {day}
                          {start && <span className="absolute bottom-1.5 size-1.5 rounded-full bg-white sm:bottom-2" />}
                        </button>
                      );
                    }
                    const departure = departuresByDate.get(iso);
                    const soldOut = !!departure && departure.seats_left <= 0;
                    const selected = departure?.id === depId;
                    const limited = !!departure && !soldOut && departure.seats_left <= 3;
                    return (
                      <button key={iso} type="button" disabled={!departure || soldOut} onClick={() => departure && setDepId(departure.id)} aria-pressed={selected}
                        aria-label={departure ? `${formatRange(departure.start_date, departure.end_date)}, ${seatsLabel(departure.seats_left)}` : iso}
                        className={cn("relative flex h-12 flex-col items-center justify-center rounded-xl text-sm transition sm:h-14",
                          selected ? "bg-brand-800 font-bold text-white shadow-[0_8px_18px_-8px_#064a42]" : soldOut ? "cursor-not-allowed text-[#b9bdb6] line-through" : departure ? "font-bold text-ink hover:bg-white" : "cursor-default text-[#8b948f]")}>
                        <span className={cn(departure && "sm:-mt-2")}>{day}</span>
                        {departure && <span className={cn("absolute bottom-1.5 size-1.5 rounded-full sm:hidden", selected ? "bg-white" : soldOut ? "bg-[#c9ccc6]" : limited ? "bg-accent-500" : "bg-brand-500")} />}
                        {departure && <span className={cn("absolute bottom-1.5 hidden items-center gap-1 text-[11px] font-bold no-underline sm:flex", selected ? "text-white/90" : soldOut ? "text-[#b9bdb6]" : limited ? "text-accent-600" : "text-brand-600")}><i className={cn("size-1.5 rounded-full", selected ? "bg-white" : soldOut ? "bg-[#c9ccc6]" : limited ? "bg-accent-500" : "bg-brand-500")} />{soldOut ? "Full" : `${departure.seats_left} left`}</span>}
                      </button>
                    );
                  })}
                </div>
                {!upcoming.length ? (
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted">
                    <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-[3px] bg-brand-800" /> Start and end</span>
                    <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-[3px] bg-brand-100" /> Your trip</span>
                  </div>
                ) : (
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted">
                  <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-brand-500" /> Departure</span>
                  <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-accent-500" /> Limited places</span>
                  <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#c9ccc6]" /> Sold out</span>
                </div>
                )}
              </div>
              {!upcoming.length && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-sand-200 px-4 py-3">
                  <span>
                    <span className="block text-[15px] font-bold text-ink">{date ? formatRange(date, flexEnd) : "No date chosen yet"}</span>
                    <span className="text-xs font-semibold text-muted">{date ? `${tripDays} ${tripDays === 1 ? "day" : "days"} · the operator confirms availability` : "Tap a day on the calendar"}</span>
                  </span>
                  {p.groupSizeMax ? <span className="rounded-full bg-accent-50 px-3 py-1 text-xs font-bold text-accent-700">Up to {p.groupSizeMax} travellers</span> : null}
                </div>
              )}
              {upcoming.length > 0 && <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {upcoming.map((d) => {
                  const selected = depId === d.id, sold = d.seats_left <= 0, few = !sold && d.seats_left <= 3;
                  return (
                    <button key={d.id} type="button" disabled={sold} aria-pressed={selected} onClick={() => { setDepId(d.id); const v = new Date(d.start_date + "T12:00:00"); setCalendarMonth(new Date(v.getFullYear(), v.getMonth(), 1)); }}
                      className={cn("min-w-0 rounded-2xl border-[1.5px] px-4 py-3 text-left transition", selected ? "border-brand-800 bg-brand-800 text-white" : sold ? "cursor-not-allowed border-dashed border-sand-200 bg-sand/60 text-muted" : "border-sand-200 bg-white hover:border-brand-400")}>
                      <span className={cn("block text-[15px] font-bold", sold && "text-muted")}>{formatRange(d.start_date, d.end_date)}</span>
                      <span className={cn("mt-0.5 flex justify-between gap-2 text-xs font-semibold", selected ? "text-white/80" : few ? "text-accent-600" : "text-muted")}>
                        <span>{seatsLabel(d.seats_left)}</span>
                        {!sold && <span className={selected ? "text-white" : "text-ink"}>{formatKes(d.price ?? p.adultPrice, p.currency)}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>}
            </div>

          <div className="mt-8">
            <StepTitle n={2} title="Who’s travelling" text={p.minAge ? `Minimum age ${p.minAge}.` : "Prices are per person."} />
            <div className="mt-3 divide-y divide-sand-200 rounded-[20px] bg-sand px-4">
              <Counter label="Adults" hint={p.youthPrice != null ? "18+" : p.childPrice != null ? "13+" : ""} price={formatKes(adultPrice, p.currency)} value={adults} onChange={setAdults} max={cap - youths - children} />
              {p.youthPrice != null && <Counter label="Youth" hint="13–17" price={formatKes(youthPrice, p.currency)} value={youths} onChange={setYouths} max={cap - adults - children} />}
              {p.childPrice != null && <Counter label="Children" hint={`${p.minAge ?? 0}–12`} price={formatKes(childPrice, p.currency)} value={children} onChange={setChildren} max={cap - adults - youths} />}
            </div>
          </div>

          {p.extras.length > 0 && (
            <fieldset className="mt-8">
              <legend className="w-full"><StepTitle n={3} title="Add extras" text="Optional, added to your estimate." /></legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {p.extras.map((e) => {
                  const on = chosen.includes(e.name);
                  return (
                    <label key={e.name} className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] p-3.5 text-sm transition", on ? "border-brand-500 bg-brand-50" : "border-sand-200 hover:border-brand-300")}>
                      <input type="checkbox" className="mt-0.5 size-4 accent-[#0d9482]" checked={on} onChange={(ev) => setChosen((c) => (ev.target.checked ? [...c, e.name] : c.filter((x) => x !== e.name)))} />
                      <span className="flex-1 font-semibold">{e.name}<span className="block text-xs font-normal text-muted">{formatKes(e.price, p.currency)} per {e.per}</span></span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
        </div>
      ) : (
        <form
          noValidate
          className="space-y-4 p-5 sm:p-8"
          onSubmit={handleSubmit((v) =>
            start(async () => {
              if (!ready) { setServerError("Check your selected departure and traveller count."); return; }
              if (waNum && !v.phone) { setServerError("Add your phone or WhatsApp number so the operator can reach you."); return; }
              setServerError(null);
              const r = await submitEnquiry({
                ...v, companyId: p.companyId, packageId: p.packageId, departureId: dep?.id ?? "", travelDate: dep ? "" : date,
                kind: "booking", adults, youths, children, extras: chosen, travellers: Math.max(1, people),
              });
              if (!r.ok) { setServerError(r.error); return; }
              setStep("done");
              if (waNum) {
                // The request is saved in the operator's dashboard; WhatsApp opens with every detail typed in.
                const url = `https://wa.me/${waNum}?text=${encodeURIComponent(bookingMessage(v))}`;
                setSentWa(url);
                try { navigator.sendBeacon?.("/api/track", JSON.stringify({ event: "whatsapp_click", company: p.companyId })); } catch { /* analytics only */ }
                window.location.assign(url);
              }
            }),
          )}
        >
          <button type="button" onClick={() => changeStep("tickets")} className="inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline"><ChevronLeft className="size-4" /> Change dates & travellers</button>
          <StepTitle n={2} title="Your details" text="The operator replies to you directly to confirm." />
          {p.isSample && <p className="rounded-xl bg-accent-50 p-3 text-sm text-accent-700">This is a sample offer, so nothing will be sent.</p>}
          <div className="hidden" aria-hidden><input tabIndex={-1} autoComplete="off" {...register("website")} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="bk-name">Full name</Label>
              <Input id="bk-name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
              {errors.name && <p className="mt-1 text-xs text-accent-600">{errors.name.message}</p>}
            </div>
            <div>
              <Label htmlFor="bk-email">Email</Label>
              <Input id="bk-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
              {errors.email && <p className="mt-1 text-xs text-accent-600">{errors.email.message}</p>}
            </div>
            <div>
              <Label htmlFor="bk-phone">Phone / WhatsApp{waNum ? "" : " (optional)"}</Label>
              <Input id="bk-phone" type="tel" autoComplete="tel" placeholder="+254…" aria-invalid={!!errors.phone} {...register("phone")} />
              {errors.phone && <p className="mt-1 text-xs text-accent-600">{errors.phone.message}</p>}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="bk-msg">Notes (optional)</Label>
              <Textarea id="bk-msg" rows={3} placeholder="Pick-up point, dietary needs, room arrangement…" {...register("message")} />
            </div>
          </div>
          {serverError && <p className="rounded-xl bg-accent-50 p-3 text-sm text-accent-700" role="alert">{serverError}</p>}
          <Button type="submit" className="h-[52px] w-full rounded-full bg-brand-800 text-[15px] hover:bg-brand-900" disabled={pending}>{pending ? "Opening WhatsApp…" : waNum ? <><WhatsAppIcon className="size-5" /> Book on WhatsApp</> : <>Send booking request <ArrowRight /></>}</Button>
          {waNum && <p className="text-center text-xs text-muted">We save your request, then open WhatsApp with your trip details filled in{viaSite ? ". Our team passes it to the operator." : ` for ${operatorName}.`}</p>}
        </form>
      )}
      </div>

      {/* Summary card: the trip, the total and the next step stay in view */}
      <aside className="min-w-0 overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_-30px_#064a4240] ring-1 ring-sand-200 lg:sticky lg:top-[calc(var(--site-header-height)+76px)]">
        {p.coverUrl && <div className="relative aspect-[16/9] overflow-hidden"><Image src={p.coverUrl} alt={p.title} fill sizes="360px" className="object-cover" /></div>}
        <div className="p-6">
          <h3 className="text-xl font-extrabold leading-tight tracking-tight text-ink">{p.title}</h3>
          <p className="mt-1 text-sm text-muted">{[p.destination, p.duration].filter(Boolean).join(" · ")}</p>
          <dl className="mt-5 space-y-2.5 border-t border-sand-200 pt-4 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted">Departure</dt><dd className="text-right font-bold text-ink">{dateText}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Adults</dt><dd className="text-right font-bold text-ink">{priceLine(adults, adultPrice)}</dd></div>
            {youths > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Youth</dt><dd className="text-right font-bold text-ink">{priceLine(youths, youthPrice)}</dd></div>}
            {children > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Children</dt><dd className="text-right font-bold text-ink">{priceLine(children, childPrice)}</dd></div>}
            {chosen.length > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Extras</dt><dd className="font-bold text-ink">{formatKes(extrasTotal, p.currency)}</dd></div>}
          </dl>
          {dep && people > cap && <p role="alert" className="mt-3 rounded-xl bg-accent-50 p-3 text-xs text-accent-700">Only {cap} places are available for this departure. Reduce the number of travellers to continue.</p>}
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-sand-200 pt-4" aria-live="polite">
            <span className="font-bold text-ink">Total estimate</span>
            <strong className="text-[28px] font-extrabold tracking-[-0.03em] text-ink">{formatKes(total, p.currency)}</strong>
          </div>
          {step === "tickets" && <Button type="button" className="mt-5 h-[52px] w-full rounded-full bg-brand-800 text-[15px] hover:bg-brand-900" disabled={!ready} onClick={() => changeStep("details")}>Continue to your details <ArrowRight /></Button>}
          {step !== "done" && wa && <a href={ready ? wa : undefined} target="_blank" rel="noopener" aria-disabled={!ready} className={cn("mt-2.5 flex h-[50px] items-center justify-center gap-2 rounded-full border-[1.5px] border-sand-200 text-sm font-bold text-ink hover:border-brand-500", !ready && "pointer-events-none opacity-50")}><WhatsAppIcon className="size-5" /> Enquire via WhatsApp</a>}
          <p className="mt-3 text-xs leading-relaxed text-muted">{p.isSample ? "Sample offer. Booking is unavailable." : "No payment yet. The operator confirms availability and the final price before you pay."}</p>
        </div>
        {p.operator && (
          <div className="flex items-center gap-3 border-t border-sand-200 bg-sand/60 px-6 py-4">
            <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-700 font-bold text-white">
              {p.operator.logo ? <Image src={p.operator.logo} alt={`${p.operator.name} logo`} fill sizes="44px" className="object-cover" /> : p.operator.name.slice(0, 1)}
            </span>
            <div className="min-w-0 text-sm">
              <p className="text-xs text-muted">Your tour operator</p>
              <p className="truncate font-extrabold text-ink">{p.operator.name}</p>
              <div className="mt-0.5 flex gap-3 text-xs font-bold text-brand-700">
                <Link href={`/companies/${p.operator.slug}`} className="hover:underline">View profile</Link>
                <Link href={`/companies/${p.operator.slug}#enquire`} className="hover:underline">Ask a question</Link>
              </div>
            </div>
          </div>
        )}
      </aside>
      </div>
    </div>
  );
}

function StepTitle({ n, title, text }: { n: number; title: string; text?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-800 text-sm font-extrabold text-white">{n}</span>
      <div>
        <h3 className="text-xl font-extrabold tracking-tight text-ink">{title}</h3>
        {text && <p className="mt-0.5 text-sm text-muted">{text}</p>}
      </div>
    </div>
  );
}
