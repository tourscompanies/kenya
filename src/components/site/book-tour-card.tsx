"use client";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Minus, Plus, MapPin, Clock } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WhatsAppEnquiryButton } from "./whatsapp-enquiry-button";
import { WhatsAppIcon } from "./whatsapp-icon";
import { enquirySchema, type EnquiryInput } from "@/lib/validation";
import { submitEnquiry } from "@/app/actions/enquiry";
import type { Departure, Extra } from "@/lib/types";
import Image from "next/image";
import Link from "next/link";
import { cn, formatKes, formatRange, seatsLabel } from "@/lib/utils";

type Props = {
  packageId: string; title: string; url: string; companyId: string; companyName: string; isSample: boolean;
  whatsapp: string | null; currency: string; adultPrice: number | null; youthPrice: number | null; childPrice: number | null;
  minAge: number | null; groupSizeMax: number | null; extras: Extra[]; departures: Departure[]; initialDeparture?: string;
  coverUrl?: string | null; destination?: string | null; duration?: string;
  operator?: { name: string; slug: string; tagline: string | null; logo: string | null };
};

function Counter({ label, hint, price, value, onChange, min = 0, max }: { label: string; hint: string; price: string; value: number; onChange: (n: number) => void; min?: number; max: number }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div>
        <p className="text-sm font-bold">{label} <span className="font-normal text-muted">{hint}</span></p>
        <p className="text-xs text-muted">{price}</p>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="grid size-8 place-items-center rounded-full border border-line bg-[#e9f6f3] text-brand transition hover:border-brand disabled:opacity-30" aria-label={`Fewer ${label.toLowerCase()}`}><Minus className="size-3.5" /></button>
        <span className="w-5 text-center font-bold" aria-live="polite">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="grid size-8 place-items-center rounded-full border border-line bg-[#e9f6f3] text-brand transition hover:border-brand disabled:opacity-30" aria-label={`More ${label.toLowerCase()}`}><Plus className="size-3.5" /></button>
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
  const dateText = dep ? formatRange(dep.start_date, dep.end_date) : date || "Flexible";
  const ready = !p.isSample && people > 0 && people <= cap && (upcoming.length ? !!dep && dep.seats_left >= people : true);

  const summary = [
    `Hello ${p.companyName.split(" —")[0]}, I'd like to book: ${p.title}`,
    `Date: ${dateText}`,
    `Travellers: ${adults} adult${adults === 1 ? "" : "s"}${youths ? `, ${youths} youth` : ""}${children ? `, ${children} child${children === 1 ? "" : "ren"}` : ""}`,
    chosen.length ? `Extras: ${chosen.join(", ")}` : "",
    total != null ? `Estimated total: ${formatKes(total, p.currency)}` : "",
    p.url,
  ].filter(Boolean).join("\n");
  const waNum = p.isSample ? null : p.whatsapp;
  const wa = waNum ? `https://wa.me/${waNum}?text=${encodeURIComponent(summary)}` : null;

  const { register, handleSubmit, getValues, formState: { errors } } = useForm<EnquiryInput>({
    resolver: zodResolver(enquirySchema),
    defaultValues: { companyId: p.companyId, packageId: p.packageId, name: "", email: "", phone: "", travellers: 1, message: "", website: "" },
  });

  return (
    <div id="book" className="scroll-mt-40">
      <nav aria-label="Booking progress" className="mb-5 flex flex-wrap items-center gap-2.5 text-sm font-bold">
        {["Dates & travellers", "Your details", "Request sent"].map((label, i) => <span key={label} aria-current={(step === "tickets" ? 0 : step === "details" ? 1 : 2) === i ? "step" : undefined} className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-2.5", (step === "tickets" ? 0 : step === "details" ? 1 : 2) === i ? "bg-brand-deep text-white" : "bg-[#e8ece5] text-muted")}><span className="grid size-6 place-items-center rounded-full bg-white/20 text-xs">{i + 1}</span>{label}</span>)}
      </nav>
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(260px,340px)]">
      <div className="min-w-0 rounded-[24px] border border-[#dedfd5] bg-white shadow-[0_8px_26px_#075e5309]">
      {step === "done" ? (
        <div className="p-5 text-center sm:p-7" role="status">
          <CheckCircle2 className="mx-auto mb-2 size-10 text-brand" />
          <p className="text-lg font-extrabold">Booking request sent</p>
          <p className="mt-1 text-sm text-muted">{p.companyName} will confirm availability and send payment details to your email. Nothing has been charged.</p>
        </div>
      ) : step === "tickets" ? (
        <div className="p-5 sm:p-8">
          <h2 className="mb-2 text-[25px] font-extrabold tracking-tight text-brand-deep">Choose your departure</h2>
          <p className="mb-5 text-sm text-muted">Select a date and the number of travellers to calculate your estimate.</p>
          {upcoming.length ? (
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <Label>Departure calendar</Label>
                <span className="text-[11px] text-muted">Coloured dots show availability</span>
              </div>
              <div className="rounded-2xl bg-[#f5f6ec] p-3 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <button type="button" onClick={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))} aria-label="Previous month" className="grid size-8 place-items-center rounded-full border border-line bg-white hover:border-brand hover:text-brand"><ChevronLeft className="size-4" /></button>
                  <p className="text-sm font-extrabold">{calendarMonth.toLocaleDateString("en-KE", { month: "long", year: "numeric" })}</p>
                  <button type="button" onClick={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))} aria-label="Next month" className="grid size-8 place-items-center rounded-full border border-line bg-white hover:border-brand hover:text-brand"><ChevronRight className="size-4" /></button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day} className="py-1 text-[10px] font-bold text-muted">{day}</span>)}
                  {calendarCells.map((day, i) => {
                    if (!day) return <span key={`blank-${i}`} aria-hidden className="h-11 sm:h-14" />;
                    const iso = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                    const departure = departuresByDate.get(iso);
                    const soldOut = !!departure && departure.seats_left <= 0;
                    const selected = departure?.id === depId;
                    const limited = !!departure && !soldOut && departure.seats_left <= 3;
                    return (
                      <button key={iso} type="button" disabled={!departure || soldOut} onClick={() => departure && setDepId(departure.id)} aria-pressed={selected} aria-label={departure ? `${formatRange(departure.start_date, departure.end_date)}, ${seatsLabel(departure.seats_left)}` : iso} className={cn("relative flex h-11 sm:h-14 flex-col items-center justify-center rounded-xl text-xs font-bold transition", selected ? "bg-brand text-white" : soldOut ? "cursor-not-allowed text-[#aab0aa]" : departure ? "bg-white text-ink ring-1 ring-line hover:ring-brand" : "cursor-default text-[#aab0aa]")}>
                        {day}
                        {departure && <span className={cn("mt-0.5 size-1 rounded-full", selected ? "bg-white" : soldOut ? "bg-[#b9b9b9]" : limited ? "bg-[#db8a23]" : "bg-[#278451]")} />}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted">
                  <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-[#278451]" /> Available</span>
                  <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-[#db8a23]" /> Limited</span>
                  <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-[#b9b9b9]" /> Sold out</span>
                </div>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {upcoming.map(d => <button key={d.id} type="button" disabled={d.seats_left <= 0} aria-pressed={depId === d.id} onClick={() => { setDepId(d.id); const value = new Date(d.start_date + "T12:00:00"); setCalendarMonth(new Date(value.getFullYear(), value.getMonth(), 1)); }} className={cn("min-w-0 rounded-xl border p-3 text-left transition", depId === d.id ? "border-brand-deep bg-brand-deep text-white" : d.seats_left <= 0 ? "cursor-not-allowed border-dashed border-line bg-paper text-muted opacity-70" : "border-line bg-white hover:border-brand")}>
                  <span className="block text-xs font-bold sm:text-sm">{formatRange(d.start_date, d.end_date)}</span>
                  <span className="mt-1 block text-[11px]">{seatsLabel(d.seats_left)} · {formatKes(d.price ?? p.adultPrice, p.currency)}</span>
                </button>)}
              </div>
            </div>
          ) : (
            <div>
              <Label htmlFor="bk-date">Preferred date</Label>
              <Input id="bk-date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          )}

          <div className="mt-4 divide-y divide-line border-y border-line">
            <Counter label="Adults" hint={p.youthPrice != null ? "18+" : p.childPrice != null ? "13+" : ""} price={formatKes(adultPrice, p.currency)} value={adults} onChange={setAdults} max={cap - youths - children} />
            {p.youthPrice != null && <Counter label="Youth" hint="13–17" price={formatKes(youthPrice, p.currency)} value={youths} onChange={setYouths} max={cap - adults - children} />}
            {p.childPrice != null && <Counter label="Children" hint={`${p.minAge ?? 0}–12`} price={formatKes(childPrice, p.currency)} value={children} onChange={setChildren} max={cap - adults - youths} />}
          </div>
          {p.minAge ? <p className="mt-2 text-xs text-muted">Minimum age {p.minAge}.</p> : null}

          {p.extras.length > 0 && (
            <fieldset className="mt-4">
              <legend className="mb-2 text-sm font-extrabold">Add extras</legend>
              <div className="space-y-2">
                {p.extras.map((e) => (
                  <label key={e.name} className="flex cursor-pointer items-start gap-2.5 text-sm">
                    <input type="checkbox" className="mt-0.5 size-4 accent-[#0d9482]" checked={chosen.includes(e.name)} onChange={(ev) => setChosen((c) => (ev.target.checked ? [...c, e.name] : c.filter((x) => x !== e.name)))} />
                    <span className="flex-1">{e.name}</span>
                    <span className="whitespace-nowrap text-xs font-bold text-muted">{formatKes(e.price, p.currency)} / {e.per}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}


        </div>
      ) : (
        <form
          noValidate
          className="space-y-4 p-5 sm:p-7"
          onSubmit={handleSubmit((v) =>
            start(async () => {
              if (!ready) { setServerError("Check your selected departure and traveller count."); return; }
              setServerError(null);
              const r = await submitEnquiry({
                ...v, companyId: p.companyId, packageId: p.packageId, departureId: dep?.id ?? "", travelDate: dep ? "" : date,
                kind: "booking", adults, youths, children, extras: chosen, travellers: Math.max(1, people),
              });
              if (r.ok) setStep("done");
              else setServerError(r.error);
            }),
          )}
        >
          <button type="button" onClick={() => changeStep("tickets")} className="text-sm font-bold text-brand hover:underline">← Change dates & travellers</button>
          <div className="rounded-xl bg-[#e9f6f3] p-3 text-sm">
            <p className="font-bold">{dateText}</p>
            <p className="text-muted">{people} traveller{people === 1 ? "" : "s"}{chosen.length ? ` · ${chosen.length} extra${chosen.length === 1 ? "" : "s"}` : ""} · {formatKes(total, p.currency)}</p>
          </div>
          {p.isSample && <p className="rounded-lg bg-accent-soft p-3 text-xs text-[#b83300]">This is a sample offer, so nothing will be sent.</p>}
          <div className="hidden" aria-hidden><input tabIndex={-1} autoComplete="off" {...register("website")} /></div>
          <div>
            <Label htmlFor="bk-name">Full name</Label>
            <Input id="bk-name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
            {errors.name && <p className="mt-1 text-xs text-accent">{errors.name.message}</p>}
          </div>
          <div>
            <Label htmlFor="bk-email">Email</Label>
            <Input id="bk-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
            {errors.email && <p className="mt-1 text-xs text-accent">{errors.email.message}</p>}
          </div>
          <div>
            <Label htmlFor="bk-phone">Phone / WhatsApp</Label>
            <Input id="bk-phone" type="tel" autoComplete="tel" placeholder="+254…" aria-invalid={!!errors.phone} {...register("phone")} />
            {errors.phone && <p className="mt-1 text-xs text-accent">{errors.phone.message}</p>}
          </div>
          <div>
            <Label htmlFor="bk-msg">Notes (optional)</Label>
            <Textarea id="bk-msg" rows={3} placeholder="Pick-up point, dietary needs, room arrangement…" {...register("message")} />
          </div>
          {serverError && <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{serverError}</p>}
          <Button type="submit" variant="accent" className="h-12 w-full rounded-xl" disabled={pending}>{pending ? "Sending…" : "Send booking request"}</Button>
          {waNum && (
            <WhatsAppEnquiryButton
              number={waNum}
              companyId={p.companyId}
              companyName={p.companyName.split(" —")[0]}
              buildMessage={() => {
                const v = getValues();
                return [summary, v.name && `Name: ${v.name}`, v.phone && `Phone: ${v.phone}`, v.email && `Email: ${v.email}`, v.message && `\n${v.message}`].filter(Boolean).join("\n");
              }}
            />
          )}
        </form>
      )}
      </div>
      <aside className="min-w-0 overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_12px_32px_#075e5314] lg:sticky lg:top-[calc(var(--site-header-height)+64px)]">
        {p.coverUrl && <div className="relative aspect-[16/9] overflow-hidden"><Image src={p.coverUrl} alt={p.title} fill sizes="340px" className="object-cover" /></div>}
        <div className="p-5 sm:p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand">Trip summary</p>
          <h3 className="mt-2 text-xl font-extrabold leading-tight text-brand-deep">{p.title}</h3>
          <div className="mt-3 space-y-2 text-xs text-muted">
            {p.destination && <p className="flex items-center gap-2"><MapPin className="size-4 shrink-0 text-accent" />{p.destination}</p>}
            {p.duration && <p className="flex items-center gap-2"><Clock className="size-4 shrink-0 text-brand" />{p.duration}</p>}
          </div>
          <dl className="mt-5 space-y-3 border-y border-line py-4 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted">Departure</dt><dd className="text-right font-semibold">{dateText}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">Travellers</dt><dd className="text-right font-semibold">{people}</dd></div>
            {chosen.length > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Extras</dt><dd className="font-semibold">{formatKes(extrasTotal, p.currency)}</dd></div>}
          </dl>
          {dep && people > cap && <p role="alert" className="mt-3 rounded-xl bg-accent-soft p-3 text-xs text-accent-dark">Only {cap} places are available for this departure. Reduce the number of travellers to continue.</p>}
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2" aria-live="polite"><span className="text-sm font-bold">Total estimate</span><strong className="text-2xl font-extrabold tracking-tight text-brand-deep">{formatKes(total, p.currency)}</strong></div>
          {step === "tickets" && <Button type="button" className="mt-5 h-12 w-full rounded-full" disabled={!ready} onClick={() => changeStep("details")}>Continue to your details <ArrowRight /></Button>}
          {step !== "done" && wa && <a href={ready ? wa : undefined} target="_blank" rel="noopener" aria-disabled={!ready} className={cn("mt-3 flex min-h-11 items-center justify-center gap-2 rounded-full border border-brand text-sm font-bold text-brand", !ready && "pointer-events-none opacity-50")}><WhatsAppIcon className="size-5" /> Enquire via WhatsApp</a>}
          <p className="mt-3 text-xs leading-relaxed text-muted">{p.isSample ? "Sample offer. Booking is unavailable." : "No payment is taken here. The tour operator confirms availability and the final price before payment."}</p>
        </div>
      {p.operator && (
        <div className="flex items-center gap-3 border-t border-line bg-[#e9f6f3] px-6 py-4">
          <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand text-lg font-bold text-white">
            {p.operator.logo ? <Image src={p.operator.logo} alt={`${p.operator.name} logo`} fill sizes="48px" className="object-cover" /> : p.operator.name.slice(0, 1)}
          </span>
          <div className="min-w-0 text-sm">
            <p className="text-[11px] text-muted">Your tour operator</p>
            <p className="truncate font-extrabold">{p.operator.name}</p>
            {p.operator.tagline && <p className="truncate text-xs text-muted">{p.operator.tagline}</p>}
            <div className="mt-0.5 flex gap-3 text-xs font-bold text-brand">
              <Link href={`/companies/${p.operator.slug}`} className="hover:underline">View profile →</Link>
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
