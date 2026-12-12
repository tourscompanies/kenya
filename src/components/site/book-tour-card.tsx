"use client";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Minus, Plus } from "@/lib/icons";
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
  const [date, setDate] = useState("");
  const [adults, setAdults] = useState(2);
  const [youths, setYouths] = useState(0);
  const [children, setChildren] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [step, setStep] = useState<"tickets" | "details" | "done">("tickets");
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const dep = upcoming.find((d) => d.id === depId);
  const adultPrice = dep?.price ?? p.adultPrice;
  const youthPrice = p.youthPrice ?? adultPrice;
  const childPrice = p.childPrice ?? adultPrice;
  const people = adults + youths + children;
  const cap = Math.max(1, Math.min(dep ? dep.seats_left : 50, p.groupSizeMax ?? 50));
  const extrasTotal = p.extras.filter((e) => chosen.includes(e.name)).reduce((s, e) => s + e.price * (e.per === "booking" ? 1 : people), 0);
  const total = adultPrice != null ? adults * adultPrice + youths * (youthPrice ?? 0) + children * (childPrice ?? 0) + extrasTotal : null;
  const dateText = dep ? formatRange(dep.start_date, dep.end_date) : date || "Flexible";
  const ready = people > 0 && people <= cap && (upcoming.length ? !!dep : true);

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
    <div id="book" className="scroll-mt-40 overflow-hidden rounded-[22px] border border-line border-t-[5px] border-t-brand bg-white shadow-[0_15px_45px_#1a352814]">
      <div className="border-b border-line px-6 pb-5 pt-5">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand">Plan your adventure</p>
        <p className="mt-2 text-xs text-muted">From</p>
        <p className="text-[34px] font-extrabold leading-tight tracking-[-0.05em] text-accent">{formatKes(p.adultPrice, p.currency)} {p.adultPrice != null && <span className="text-sm font-semibold tracking-normal text-muted">/ adult</span>}</p>
        <p className="mt-0.5 text-[11px] text-muted">Estimate · the company confirms the final price</p>
      </div>

      {step === "done" ? (
        <div className="p-6 text-center" role="status">
          <CheckCircle2 className="mx-auto mb-2 size-10 text-brand" />
          <p className="text-lg font-extrabold">Booking request sent</p>
          <p className="mt-1 text-sm text-muted">{p.companyName} will confirm availability and send payment details to your email. Nothing has been charged.</p>
        </div>
      ) : step === "tickets" ? (
        <div className="p-6">
          <h2 className="mb-3 text-lg font-extrabold">Book this tour</h2>
          {upcoming.length ? (
            <div>
              <Label htmlFor="bk-dep">Departure</Label>
              <select id="bk-dep" value={depId} onChange={(e) => setDepId(e.target.value)} className="h-11 w-full rounded-lg border border-input bg-white px-3 text-sm">
                {upcoming.map((d) => (
                  <option key={d.id} value={d.id} disabled={d.seats_left <= 0}>
                    {formatRange(d.start_date, d.end_date)} · {seatsLabel(d.seats_left)}
                  </option>
                ))}
              </select>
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

          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-sm font-bold">Total estimate</span>
            <strong className="text-2xl tracking-[-0.04em] text-brand">{formatKes(total, p.currency)}</strong>
          </div>
          {p.extras.length > 0 || total != null ? <p className="text-right text-[11px] text-muted">Estimate, before park fees and confirmation</p> : null}

          <Button variant="accent" className="mt-4 h-12 w-full rounded-xl" disabled={!ready} onClick={() => setStep("details")}>Book now <ArrowRight /></Button>
          {wa ? (
            <a href={ready ? wa : undefined} target="_blank" rel="noopener" aria-disabled={!ready} className={cn("mt-2.5 flex h-12 items-center justify-center gap-2 rounded-xl bg-[#25d366] text-sm font-bold text-white hover:bg-[#1ebe5b]", !ready && "pointer-events-none opacity-50")}>
              <WhatsAppIcon className="size-5" /> Book via WhatsApp
            </a>
          ) : (
            <p className="mt-2.5 rounded-lg bg-cream p-3 text-center text-xs text-muted">{p.isSample ? "Sample offer: booking is switched off." : "WhatsApp booking isn’t available for this tour."}</p>
          )}
          <p className="mt-3 text-center text-[11px] text-muted">No payment now. The company confirms and sends payment details.</p>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-3.5 p-6"
          onSubmit={handleSubmit((v) =>
            start(async () => {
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
          <button type="button" onClick={() => setStep("tickets")} className="text-sm font-bold text-brand hover:underline">← Change tickets</button>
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
      {p.operator && (
        <div className="flex items-center gap-3 border-t border-line bg-[#e9f6f3] px-6 py-4">
          <span className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand text-lg font-bold text-white">
            {p.operator.logo ? <Image src={p.operator.logo} unoptimized alt={`${p.operator.name} logo`} fill sizes="48px" className="object-cover" /> : p.operator.name.slice(0, 1)}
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
    </div>
  );
}
