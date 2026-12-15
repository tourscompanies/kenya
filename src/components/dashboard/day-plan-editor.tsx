"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, BedDouble, Copy, Plus, Trash2, UtensilsCrossed } from "@/lib/icons";
import type { ItineraryDay, Meal } from "@/lib/types";
import { cn } from "@/lib/utils";

type Draft = { key: number; title: string; text: string; stay: string; meals: Meal[] };
const MEALS: { id: Meal; label: string; short: string }[] = [
  { id: "breakfast", label: "Breakfast", short: "B" },
  { id: "lunch", label: "Lunch", short: "L" },
  { id: "dinner", label: "Dinner", short: "D" },
];
const MAX = 30;
let seq = 0;
const blank = (): Draft => ({ key: ++seq, title: "", text: "", stay: "", meals: [] });

/**
 * Day-by-day plan: one card per day with a title, what happens, where the night is spent and the meals.
 * Days can be added (up to 30), copied, moved and removed. Posts the days as JSON in "itineraryJson".
 */
export function DayPlanEditor({ defaultValue, durationField = "durationDays" }: { defaultValue?: ItineraryDay[] | null; durationField?: string }) {
  const [days, setDays] = useState<Draft[]>(() => {
    const d = (defaultValue ?? []).map((x) => ({ key: ++seq, title: x.title ?? "", text: x.text ?? "", stay: x.stay ?? "", meals: (x.meals ?? []) as Meal[] }));
    return d.length ? d : [blank()];
  });
  const [tripDays, setTripDays] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const focusKey = useRef<number | null>(null);

  // Follow the "Days" field so we can offer to match the number of days.
  useEffect(() => {
    const form = ref.current?.closest("form");
    const input = form?.querySelector<HTMLInputElement>(`[name="${durationField}"]`);
    if (!input) return;
    const read = () => setTripDays(input.value ? Number(input.value) : null);
    read();
    input.addEventListener("input", read);
    return () => input.removeEventListener("input", read);
  }, [durationField]);

  // After adding a day, put the cursor in its title.
  useEffect(() => {
    if (focusKey.current == null) return;
    ref.current?.querySelector<HTMLInputElement>(`[data-title="${focusKey.current}"]`)?.focus();
    focusKey.current = null;
  }, [days]);

  // Let the itinerary preview below update while typing.
  const notify = () => queueMicrotask(() => ref.current?.closest("form")?.dispatchEvent(new Event("input", { bubbles: true })));
  const update = (fn: (d: Draft[]) => Draft[]) => { setDays(fn); notify(); };
  const set = (i: number, patch: Partial<Draft>) => update((d) => d.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const insert = (at: number, copy?: Draft) => {
    if (days.length >= MAX) return;
    const nd = copy ? { ...copy, key: ++seq, meals: [...copy.meals] } : blank();
    focusKey.current = nd.key;
    update((d) => [...d.slice(0, at), nd, ...d.slice(at)]);
  };
  const move = (i: number, by: number) => update((d) => { const n = [...d]; const [x] = n.splice(i, 1); n.splice(i + by, 0, x); return n; });
  const remove = (i: number) => update((d) => (d.length === 1 ? [blank()] : d.filter((_, k) => k !== i)));
  const matchTrip = () => {
    if (!tripDays || tripDays < 1) return;
    update((d) => (d.length >= tripDays ? d.slice(0, tripDays) : [...d, ...Array.from({ length: Math.min(MAX, tripDays) - d.length }, blank)]));
  };

  const json = JSON.stringify(days.filter((d) => d.title.trim() || d.text.trim()).map(({ title, text, stay, meals }) => ({ title, text, stay, meals })));
  const filled = days.filter((d) => d.title.trim() || d.text.trim()).length;
  const mismatch = tripDays && tripDays > 0 && tripDays <= MAX && filled > 0 && filled !== tripDays;

  return (
    <div ref={ref} className="rounded-2xl border border-[#e2e8f0] bg-white p-4 md:p-6">
      <input type="hidden" name="itineraryJson" value={json} />
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[17px] font-extrabold">Day-by-day plan</h3>
          <p className="mt-0.5 text-sm text-muted">Say what happens each day. Travellers see this on the trip page and in the itinerary PDF.</p>
        </div>
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{filled} {filled === 1 ? "day" : "days"} planned</span>
      </header>

      {mismatch && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-accent-50 px-4 py-3 text-sm ring-1 ring-accent-100">
          <span>Your trip is <b>{tripDays} days</b> but the plan has <b>{filled}</b>.</span>
          <button type="button" onClick={matchTrip} className="font-bold text-accent-700 underline">{filled < tripDays! ? `Add ${tripDays! - filled} more` : `Keep the first ${tripDays}`}</button>
        </div>
      )}

      <ol className="space-y-3">
        {days.map((d, i) => (
          <li key={d.key} className={cn("relative rounded-2xl bg-sand/60 p-3 ring-1 ring-sand-200 sm:p-4", i < days.length - 1 && "pb-6 sm:pb-6")}>
            <div className="mb-3 flex items-center gap-2">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white", i === days.length - 1 && days.length > 1 ? "bg-accent-500" : "bg-brand-600")}>{i + 1}</span>
              <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-800">Day {i + 1}</span>
              <span className="ml-auto flex items-center gap-0.5">
                <IconBtn label={`Move day ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></IconBtn>
                <IconBtn label={`Move day ${i + 1} down`} disabled={i === days.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></IconBtn>
                <IconBtn label={`Copy day ${i + 1}`} disabled={days.length >= MAX} onClick={() => insert(i + 1, d)}><Copy className="size-4" /></IconBtn>
                <IconBtn label={`Remove day ${i + 1}`} onClick={() => remove(i)} danger><Trash2 className="size-4" /></IconBtn>
              </span>
            </div>
            <label className="block text-sm font-bold" htmlFor={`day-title-${d.key}`}>Title</label>
            <input id={`day-title-${d.key}`} data-title={d.key} value={d.title} maxLength={120} onChange={(e) => set(i, { title: e.target.value })}
              placeholder={i === 0 ? "e.g. Nairobi to Nanyuki" : "e.g. Full day in Samburu"}
              className="mt-1 h-11 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-[15px] font-semibold outline-none focus:border-brand focus:shadow-[0_0_0_4px_#0d948222]" />
            <label className="mt-3 block text-sm font-bold" htmlFor={`day-text-${d.key}`}>What happens</label>
            <textarea id={`day-text-${d.key}`} value={d.text} maxLength={2000} rows={3} onChange={(e) => set(i, { text: e.target.value })}
              placeholder="Pick-up time, drives, activities, lunch stop, game drives…"
              className="mt-1 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-brand focus:shadow-[0_0_0_4px_#0d948222]" />
            <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <label className="block text-sm font-bold" htmlFor={`day-stay-${d.key}`}>
                <span className="flex items-center gap-1.5"><BedDouble className="size-4 text-brand-600" /> Overnight <span className="font-normal text-muted">(optional)</span></span>
                <input id={`day-stay-${d.key}`} value={d.stay} maxLength={120} onChange={(e) => set(i, { stay: e.target.value })} placeholder="e.g. Samburu Sopa Lodge"
                  className="mt-1 h-11 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-sm font-normal outline-none focus:border-brand focus:shadow-[0_0_0_4px_#0d948222]" />
              </label>
              <fieldset>
                <legend className="flex items-center gap-1.5 text-sm font-bold"><UtensilsCrossed className="size-4 text-brand-600" /> Meals</legend>
                <div className="mt-1 flex gap-1.5">
                  {MEALS.map((m) => {
                    const on = d.meals.includes(m.id);
                    return (
                      <button key={m.id} type="button" role="checkbox" aria-checked={on} onClick={() => set(i, { meals: on ? d.meals.filter((x) => x !== m.id) : MEALS.map((x) => x.id).filter((x) => x === m.id || d.meals.includes(x)) })}
                        className={cn("h-11 rounded-xl px-3 text-sm font-bold ring-1 transition", on ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink ring-[#e2e8f0] hover:ring-brand-300")}>
                        <span className="sm:hidden">{m.short}</span><span className="hidden sm:inline">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>
            {i < days.length - 1 && days.length < MAX && (
              <button type="button" onClick={() => insert(i + 1)} className="absolute -bottom-3 left-1/2 z-[1] inline-flex h-7 -translate-x-1/2 items-center gap-1 rounded-full bg-white px-3 text-xs font-bold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
                <Plus className="size-3.5" /> Insert day
              </button>
            )}
          </li>
        ))}
      </ol>

      <button type="button" onClick={() => insert(days.length)} disabled={days.length >= MAX}
        className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-300 text-sm font-bold text-brand-700 hover:bg-brand-50 disabled:opacity-50">
        <Plus className="size-4" /> {days.length >= MAX ? `Up to ${MAX} days` : `Add day ${days.length + 1}`}
      </button>
    </div>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={cn("grid size-9 place-items-center rounded-lg text-muted transition disabled:opacity-30", danger ? "hover:bg-red-50 hover:text-red-600" : "hover:bg-white hover:text-brand-700")}>
      {children}
    </button>
  );
}
