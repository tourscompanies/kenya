"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, FileDown, X } from "@/lib/icons";
import { BRAND, LAYOUTS, SWATCHES, isHex, toView, type ItineraryView, type LayoutId } from "@/lib/itinerary-html/data";
import { ItineraryDocument } from "@/components/itinerary/itinerary-document";
import { cn } from "@/lib/utils";

export type PickerCompany = { name: string; logo_url: string | null; phone: string | null; email: string | null; whatsapp: string | null; website: string | null; licence_verified: boolean };

const lines = (v: FormDataEntryValue | null) => String(v ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? null : Number(v));

/** The package form as it is right now (unsaved changes included), as an itinerary. */
function readForm(form: HTMLFormElement, company: PickerCompany, colours: { primary: string; accent: string }): ItineraryView {
  const fd = new FormData(form);
  const itinerary = lines(fd.get("itinerary")).map((l, i) => {
    const c = l.indexOf(":");
    return { day: i + 1, title: c > 0 ? l.slice(0, c).trim() : l, text: c > 0 ? l.slice(c + 1).trim() : "" };
  });
  return toView({
    slug: "preview",
    title: String(fd.get("title") || "") || "Your trip title",
    summary: String(fd.get("summary") || "") || null,
    description: String(fd.get("description") || "") || null,
    destination: String(fd.get("destination") || "") || null,
    travel_style: String(fd.get("travelStyle") || "") || null,
    duration_days: num(fd.get("durationDays")) ?? 1,
    duration_nights: num(fd.get("durationNights")) ?? 0,
    price_from: num(fd.get("priceFrom")),
    currency: "KES",
    group_size_max: num(fd.get("groupSizeMax")),
    min_age: num(fd.get("minAge")),
    highlights: lines(fd.get("highlights")),
    itinerary: itinerary.length ? itinerary : [{ day: 1, title: "Add your days in the Itinerary box above", text: "One day per line, as “Title: what happens”." }],
    inclusions: lines(fd.get("inclusions")),
    exclusions: lines(fd.get("exclusions")),
    good_to_know: lines(fd.get("goodToKnow")),
    cover_url: String(fd.get("coverUrl") || "") || null,
    gallery: lines(fd.get("gallery")),
    itinerary_primary: colours.primary,
    itinerary_accent: colours.accent,
  }, company, { siteUrl: window.location.origin });
}

/** A whole layout, shrunk to a card. */
function Mini({ v, id }: { v: ItineraryView; id: LayoutId }) {
  return (
    <div className="relative h-full overflow-hidden" aria-hidden>
      <div className="pointer-events-none absolute left-0 top-0 w-[880px] origin-top-left" style={{ transform: "scale(var(--mini-scale, 0.2))" }}>
        <ItineraryDocument v={v} layout={id} />
      </div>
    </div>
  );
}

/** Choose the itinerary design and colours for this package, with live previews of the content typed so far. */
export function ItineraryTemplatePicker({ defaultValue, defaultPrimary, defaultAccent, company }: { defaultValue?: string | null; defaultPrimary?: string | null; defaultAccent?: string | null; company?: PickerCompany | null }) {
  const [picked, setPicked] = useState<LayoutId>(LAYOUTS.some((t) => t.id === defaultValue) ? (defaultValue as LayoutId) : "safari");
  const [primary, setPrimary] = useState(isHex(defaultPrimary) ? defaultPrimary : BRAND.primary);
  const [accent, setAccent] = useState(isHex(defaultAccent) ? defaultAccent : BRAND.accent);
  const [view, setView] = useState<ItineraryView | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const co: PickerCompany = company ?? { name: "Your company", logo_url: null, phone: null, email: null, whatsapp: null, website: null, licence_verified: false };
  const custom = primary.toLowerCase() !== BRAND.primary.toLowerCase() || accent.toLowerCase() !== BRAND.accent.toLowerCase();

  const refresh = useCallback(() => {
    const form = ref.current?.closest("form");
    if (form) setView(readForm(form, co, { primary, accent }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primary, accent, co.name]);

  // Keep the previews in step with the form while the company types.
  useEffect(() => {
    refresh();
    const form = ref.current?.closest("form");
    if (!form) return;
    let t: ReturnType<typeof setTimeout>;
    const onInput = () => { clearTimeout(t); t = setTimeout(refresh, 400); };
    form.addEventListener("input", onInput);
    form.addEventListener("change", onInput);
    return () => { clearTimeout(t); form.removeEventListener("input", onInput); form.removeEventListener("change", onInput); };
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  const name = LAYOUTS.find((l) => l.id === picked)?.name;

  return (
    <div ref={ref} className="rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d] sm:p-6">
      <input type="hidden" name="itineraryTemplate" value={picked} />
      <input type="hidden" name="itineraryPrimary" value={custom ? primary : ""} />
      <input type="hidden" name="itineraryAccent" value={custom ? accent : ""} />

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-extrabold"><FileDown className="size-5 text-brand" /> Itinerary design</h3>
          <p className="mt-1 max-w-xl text-sm text-muted">Travellers can open this trip as a designed itinerary and save it as a PDF. Pick a layout and your colours; the previews use what you’ve typed above.</p>
        </div>
        <button type="button" onClick={() => { refresh(); setOpen(true); }} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-800 px-5 text-sm font-bold text-white hover:bg-brand-900"><Eye className="size-4" /> Full preview</button>
      </div>

      {/* Colours */}
      <div className="mb-5 rounded-2xl bg-sand p-4">
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-sm font-bold">Primary colour
            <span className="mt-1.5 flex items-center gap-2 rounded-xl bg-white p-1.5 pr-3 ring-1 ring-sand-200">
              <input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="size-9 cursor-pointer rounded-lg border-0 bg-transparent p-0" aria-label="Primary colour" />
              <span className="font-mono text-sm uppercase">{primary}</span>
            </span>
          </label>
          <label className="text-sm font-bold">Accent colour
            <span className="mt-1.5 flex items-center gap-2 rounded-xl bg-white p-1.5 pr-3 ring-1 ring-sand-200">
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="size-9 cursor-pointer rounded-lg border-0 bg-transparent p-0" aria-label="Accent colour" />
              <span className="font-mono text-sm uppercase">{accent}</span>
            </span>
          </label>
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 text-sm font-bold">Presets</p>
            <div className="flex flex-wrap gap-2">
              {SWATCHES.map((s) => {
                const on = s.primary.toLowerCase() === primary.toLowerCase() && s.accent.toLowerCase() === accent.toLowerCase();
                return (
                  <button key={s.name} type="button" onClick={() => { setPrimary(s.primary); setAccent(s.accent); }} title={s.name}
                    className={cn("flex h-10 items-center gap-2 rounded-full bg-white pl-1.5 pr-3 text-xs font-bold ring-1 transition", on ? "ring-2 ring-ink" : "ring-sand-200 hover:ring-brand-400")}>
                    <span className="flex"><i className="size-6 rounded-full ring-2 ring-white" style={{ background: s.primary }} /><i className="-ml-2 size-6 rounded-full ring-2 ring-white" style={{ background: s.accent }} /></span>{s.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">{custom ? "Using your own colours for this itinerary." : "Using the Tour Companies in Kenya colours. Pick your own brand colours above if you like."}</p>
      </div>

      {/* Layouts */}
      <div role="radiogroup" aria-label="Itinerary layout" className="grid grid-cols-2 gap-3 sm:grid-cols-3 [--mini-scale:0.198] sm:[--mini-scale:0.219]">
        {LAYOUTS.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={picked === t.id} onClick={() => setPicked(t.id)} onDoubleClick={() => { setPicked(t.id); refresh(); setOpen(true); }}
            className={cn("group rounded-2xl border-2 p-2 text-left transition", picked === t.id ? "border-brand-600 bg-brand-50" : "border-sand-200 hover:border-brand-300")}>
            <div className="aspect-[3/4] overflow-hidden rounded-xl bg-sand ring-1 ring-black/5">{view && <Mini v={view} id={t.id} />}</div>
            <p className="mt-2 flex items-center justify-between gap-2 text-sm font-extrabold">{t.name}{picked === t.id && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">Chosen</span>}</p>
            <p className="text-xs leading-snug text-muted">{t.text}</p>
          </button>
        ))}
      </div>

      {open && view && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-ink/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Itinerary preview">
          <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-white px-4 py-3">
            <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {LAYOUTS.map((t) => (
                <button key={t.id} type="button" onClick={() => setPicked(t.id)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-sm font-bold", picked === t.id ? "bg-brand-800 text-white" : "bg-sand text-ink hover:bg-brand-50")}>{t.name}</button>
              ))}
            </div>
            <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 items-center gap-2 rounded-full bg-sand px-4 text-sm font-bold"><X className="size-4" /> Close</button>
          </div>
          <div className="flex-1 overflow-y-auto bg-sand py-6" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
            <ItineraryDocument v={view} layout={picked} />
            <p className="mt-4 text-center text-sm text-muted">Preview of “{name}”. Save the package to keep this design and colours.</p>
          </div>
        </div>
      )}
    </div>
  );
}
