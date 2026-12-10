"use client";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EnquiryForm } from "./enquiry-form";
import type { Departure } from "@/lib/types";
import { cn, formatKes, formatRange, seatsLabel } from "@/lib/utils";

type Props = {
  departures: Departure[];
  priceFrom: number | null;
  currency: string;
  companyId: string;
  companyName: string;
  packageId: string;
  isSample: boolean;
  title: string;
  subtitle: string;
  groupSizeMax: number | null;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const monthFmt = new Intl.DateTimeFormat("en-KE", { month: "long", year: "numeric", timeZone: "UTC" });
const ym = (d: string) => d.slice(0, 7);

function tone(left: number) {
  if (left <= 0) return "sold";
  if (left <= 3) return "limited";
  return "open";
}

export function BookingWidget(p: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = useMemo(() => p.departures.filter((d) => d.end_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date)), [p.departures, today]);
  const firstOpen = upcoming.find((d) => d.seats_left > 0);
  const [selectedId, setSelectedId] = useState<string | undefined>(firstOpen?.id);
  const selected = upcoming.find((d) => d.id === selectedId);
  const months = useMemo(() => Array.from(new Set(upcoming.map((d) => ym(d.start_date)))), [upcoming]);
  const [monthIdx, setMonthIdx] = useState(Math.max(0, months.indexOf(ym(firstOpen?.start_date ?? upcoming[0]?.start_date ?? today))));
  const [travellers, setTravellers] = useState(2);
  const [step, setStep] = useState<1 | 2>(1);

  if (!upcoming.length)
    return (
      <div className="rounded-2xl bg-white p-6">
        <h3 className="text-xl font-extrabold">No fixed departures listed</h3>
        <p className="mb-5 mt-1 text-sm text-muted">This trip runs on request. Send your preferred dates and the company will confirm availability.</p>
        <EnquiryForm companyId={p.companyId} companyName={p.companyName} packageId={p.packageId} isSample={p.isSample} />
      </div>
    );

  const month = months[monthIdx] ?? ym(today);
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const byStart = new Map(upcoming.map((d) => [d.start_date, d]));
  const unit = selected?.price ?? p.priceFrom;
  const maxTravellers = Math.max(1, Math.min(selected?.seats_left ?? 20, p.groupSizeMax ?? 20));
  const total = unit != null ? unit * travellers : null;

  return (
    <div>
      <ol className="mb-5 flex flex-wrap gap-2" aria-label="Steps">
        {["Dates", "Your details"].map((label, i) => (
          <li key={label} className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-bold", step === i + 1 ? "bg-[#1f3a2c] text-white" : "bg-[#ebeee3] text-[#4f6554]")} aria-current={step === i + 1 ? "step" : undefined}>
            <span className={cn("grid size-5 place-items-center rounded-full text-[11px]", step === i + 1 ? "bg-white text-ink" : "bg-white")}>{i + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <div className="rounded-2xl bg-white p-5 md:p-7">
          {step === 1 ? (
            <>
              <div className="mb-4 flex items-start gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">1</span>
                <div>
                  <h3 className="text-xl font-extrabold">Choose your departure</h3>
                  <p className="text-sm text-muted">Dates with a dot have places left. Sold-out dates are greyed out.</p>
                </div>
              </div>

              <div className="rounded-xl bg-cream p-4">
                <div className="mb-3 flex items-center justify-between">
                  <button type="button" className="grid size-9 place-items-center rounded-full border border-line bg-white disabled:opacity-30" onClick={() => setMonthIdx((i) => i - 1)} disabled={monthIdx <= 0} aria-label="Previous month"><ChevronLeft className="size-4" /></button>
                  <strong aria-live="polite">{monthFmt.format(first)}</strong>
                  <button type="button" className="grid size-9 place-items-center rounded-full border border-line bg-white disabled:opacity-30" onClick={() => setMonthIdx((i) => i + 1)} disabled={monthIdx >= months.length - 1} aria-label="Next month"><ChevronRight className="size-4" /></button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center" role="grid">
                  {WEEKDAYS.map((w) => <div key={w} className="py-1 text-[11px] font-bold text-muted">{w}</div>)}
                  {Array.from({ length: lead }, (_, i) => <div key={`b${i}`} />)}
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const day = i + 1;
                    const iso = `${month}-${String(day).padStart(2, "0")}`;
                    const dep = byStart.get(iso);
                    const inRange = selected && iso >= selected.start_date && iso <= selected.end_date;
                    const isStart = selected?.start_date === iso;
                    if (!dep)
                      return (
                        <div key={iso} className={cn("grid h-11 place-items-center rounded-lg text-sm text-[#9aa39d]", inRange && "bg-brand-mint text-brand")}>{day}</div>
                      );
                    const t = tone(dep.seats_left);
                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={t === "sold"}
                        onClick={() => {
                          setSelectedId(dep.id);
                          setTravellers((n) => Math.min(n, Math.max(1, dep.seats_left)));
                        }}
                        aria-pressed={isStart}
                        aria-label={`${formatRange(dep.start_date, dep.end_date)}, ${seatsLabel(dep.seats_left)}`}
                        className={cn(
                          "relative grid h-11 place-items-center rounded-lg text-sm font-bold transition",
                          isStart ? "bg-brand text-white" : inRange ? "bg-brand-mint text-brand" : "text-ink hover:bg-white",
                          t === "sold" && "cursor-not-allowed text-[#b6bdb8] line-through",
                        )}
                      >
                        {day}
                        <span className={cn("absolute bottom-1.5 size-1 rounded-full", isStart ? "bg-white" : t === "open" ? "bg-brand" : t === "limited" ? "bg-[#c2621a]" : "bg-[#c5cbc6]")} />
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-brand" /> Departure</span>
                  <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-[#c2621a]" /> Limited places</span>
                  <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-[#c5cbc6]" /> Sold out</span>
                </div>
              </div>

              <div className="mt-4 grid max-h-[260px] gap-2 overflow-auto pr-1 sm:grid-cols-2">
                {upcoming.map((d) => {
                  const t = tone(d.seats_left);
                  const on = d.id === selectedId;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      disabled={t === "sold"}
                      onClick={() => {
                        setSelectedId(d.id);
                        setMonthIdx(months.indexOf(ym(d.start_date)));
                        setTravellers((n) => Math.min(n, Math.max(1, d.seats_left)));
                      }}
                      aria-pressed={on}
                      className={cn(
                        "rounded-lg border px-3.5 py-2.5 text-left",
                        on ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-brand",
                        t === "sold" && "cursor-not-allowed border-dashed text-[#9aa39d]",
                      )}
                    >
                      <span className="block text-sm font-bold">{formatRange(d.start_date, d.end_date)}</span>
                      <span className={cn("block text-xs", on ? "text-[#d4ecdb]" : t === "limited" ? "text-[#c2621a]" : "text-muted")}>
                        {seatsLabel(d.seats_left)}
                        {d.price != null && d.price !== p.priceFrom && ` · ${formatKes(d.price, p.currency)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setStep(1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">
                <ArrowLeft className="size-4" /> Change dates
              </button>
              <div className="mb-4 flex items-start gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">2</span>
                <div>
                  <h3 className="text-xl font-extrabold">Your details</h3>
                  <p className="text-sm text-muted">{p.companyName} will confirm availability and send you payment details directly.</p>
                </div>
              </div>
              <EnquiryForm
                companyId={p.companyId}
                companyName={p.companyName}
                packageId={p.packageId}
                departureId={selected?.id}
                departureLabel={selected ? formatRange(selected.start_date, selected.end_date) : undefined}
                travellers={travellers}
                isSample={p.isSample}
              />
            </>
          )}
        </div>

        <aside className="h-fit rounded-2xl bg-white p-5 xl:sticky xl:top-24">
          <h3 className="text-lg font-extrabold leading-tight">{p.title}</h3>
          <p className="mt-0.5 text-xs text-muted">{p.subtitle}</p>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted">Departure</dt><dd className="text-right font-bold">{selected ? formatRange(selected.start_date, selected.end_date) : "Choose a date"}</dd></div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Travellers</dt>
              <dd className="flex items-center gap-2">
                <button type="button" className="grid size-7 place-items-center rounded-full border border-line disabled:opacity-30" onClick={() => setTravellers((n) => Math.max(1, n - 1))} disabled={travellers <= 1 || step === 2} aria-label="Fewer travellers"><Minus className="size-3.5" /></button>
                <span className="w-5 text-center font-bold" aria-live="polite">{travellers}</span>
                <button type="button" className="grid size-7 place-items-center rounded-full border border-line disabled:opacity-30" onClick={() => setTravellers((n) => Math.min(maxTravellers, n + 1))} disabled={travellers >= maxTravellers || step === 2} aria-label="More travellers"><Plus className="size-3.5" /></button>
              </dd>
            </div>
            {unit != null && <div className="flex justify-between gap-3"><dt className="text-muted">Price</dt><dd className="font-bold">{travellers} × {formatKes(unit, p.currency)}</dd></div>}
          </dl>
          <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
            <span className="font-bold">Estimated total</span>
            <strong className="text-2xl tracking-[-0.03em]">{formatKes(total, p.currency)}</strong>
          </div>
          {step === 1 && (
            <Button className="mt-4 h-12 w-full rounded-full" disabled={!selected} onClick={() => setStep(2)}>
              Continue <ArrowRight />
            </Button>
          )}
          <p className="mt-3 text-xs text-muted">No payment here. The company confirms the final price, including park fees, before you pay.</p>
        </aside>
      </div>
    </div>
  );
}
