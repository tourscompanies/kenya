"use client";
import { useEffect, useRef, useState } from "react";
import { Eye, FileDown, Loader2, X } from "@/lib/icons";
import { TEMPLATES, type TemplateId } from "@/lib/itinerary-pdf/meta";
import { cn } from "@/lib/utils";

/* A tiny drawing of each design, so companies can tell them apart before previewing. */
function Thumb({ id }: { id: TemplateId }) {
  if (id === "minimal")
    return (
      <div className="flex h-full flex-col gap-1.5 bg-white p-2">
        <div className="h-[42%] rounded-md bg-[#cfe3df]" />
        <div className="h-2 w-3/4 rounded bg-[#14231f]" />
        <div className="h-0.5 w-5 bg-[#0d9482]" />
        {[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-1.5"><span className="text-[9px] font-extrabold leading-none text-[#bfdcd6]">0{i + 1}</span><span className="h-1 flex-1 rounded bg-[#e4e1d8]" /></div>)}
      </div>
    );
  if (id === "journal")
    return (
      <div className="flex h-full flex-col gap-1.5 bg-[#073e36] p-2">
        <div className="h-2 w-4/5 rounded bg-white" />
        <div className="h-1 w-6 rounded bg-[#ef4300]" />
        <div className="mt-1 -rotate-2 rounded-sm bg-white p-1"><div className="h-9 rounded-sm bg-[#e8b77a]" /></div>
        <div className="mt-auto grid grid-cols-3 gap-1">{[0, 1, 2].map((i) => <div key={i} className="h-2.5 rounded-sm bg-white/15" />)}</div>
      </div>
    );
  return (
    <div className="flex h-full flex-col bg-[#f7f6f2]">
      <div className="relative h-[55%] bg-[#e8b77a]"><div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#07231e] to-transparent" /><div className="absolute bottom-1.5 left-2 h-1.5 w-3/4 rounded bg-white" /></div>
      <div className="flex flex-1 flex-col gap-1 p-2">
        {[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", i === 2 ? "bg-[#ef4300]" : "bg-[#0d9482]")} /><span className="h-1 flex-1 rounded bg-[#d9d6cc]" /></div>)}
      </div>
    </div>
  );
}

const lines = (v: FormDataEntryValue | null) => String(v ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? null : Number(v));

/** Read the package form as it is right now (unsaved changes included) for the preview. */
function formToPackage(form: HTMLFormElement) {
  const fd = new FormData(form);
  const itinerary = lines(fd.get("itinerary")).map((l, i) => {
    const c = l.indexOf(":");
    return { day: i + 1, title: c > 0 ? l.slice(0, c).trim() : l, text: c > 0 ? l.slice(c + 1).trim() : "" };
  });
  return {
    companyId: String(fd.get("adminCompanyId") || "") || undefined,
    pkg: {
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
      languages: lines(fd.get("languages")),
      highlights: lines(fd.get("highlights")),
      itinerary,
      inclusions: lines(fd.get("inclusions")),
      exclusions: lines(fd.get("exclusions")),
      good_to_know: lines(fd.get("goodToKnow")),
      cover_url: String(fd.get("coverUrl") || "") || null,
      gallery: lines(fd.get("gallery")),
    },
  };
}

/** Choose the PDF design for this package and preview it with the content typed so far. */
export function ItineraryTemplatePicker({ defaultValue }: { defaultValue?: string | null }) {
  const [picked, setPicked] = useState<TemplateId>(TEMPLATES.some((t) => t.id === defaultValue) ? (defaultValue as TemplateId) : "safari");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdf, setPdf] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => () => { if (pdf) URL.revokeObjectURL(pdf); }, [pdf]);
  useEffect(() => {
    if (!pdf) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPdf(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pdf]);

  async function preview(template: TemplateId) {
    const form = ref.current?.closest("form");
    if (!form) return;
    setBusy(true);
    setError(null);
    // Phones can't show a PDF inside the page; open a tab straight away (before the await) so pop-up blockers allow it.
    const small = window.matchMedia("(max-width: 767px)").matches;
    const tab = small ? window.open("", "_blank") : null;
    try {
      const res = await fetch("/api/itinerary/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ template, ...formToPackage(form) }) });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Preview failed");
      const url = URL.createObjectURL(await res.blob());
      if (tab) tab.location.href = url;
      else setPdf(url);
    } catch (e) {
      tab?.close();
      setError(e instanceof Error ? e.message : "Preview failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={ref} className="rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d] sm:p-6">
      <input type="hidden" name="itineraryTemplate" value={picked} />
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-extrabold"><FileDown className="size-5 text-brand" /> PDF itinerary design</h3>
          <p className="mt-1 text-sm text-muted">Travellers can download this trip as a designed PDF. Pick a look and preview it with what you’ve typed above.</p>
        </div>
        <button type="button" onClick={() => preview(picked)} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-bold text-white hover:bg-brand-deep disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Eye className="size-4" />} {busy ? "Building preview…" : "Preview PDF"}
        </button>
      </div>
      <div role="radiogroup" aria-label="PDF itinerary design" className="grid gap-3 sm:grid-cols-3">
        {TEMPLATES.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={picked === t.id} onClick={() => setPicked(t.id)}
            className={cn("group rounded-xl border-2 p-2 text-left transition", picked === t.id ? "border-brand bg-brand-mint/40" : "border-line hover:border-brand/50")}>
            <div className="aspect-[3/4] overflow-hidden rounded-lg ring-1 ring-black/5"><Thumb id={t.id} /></div>
            <p className="mt-2 flex items-center justify-between gap-2 text-sm font-extrabold">{t.name}{picked === t.id && <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">Chosen</span>}</p>
            <p className="text-xs text-muted">{t.text}</p>
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-accent-dark">{error}</p>}

      {pdf && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="PDF itinerary preview" onClick={() => setPdf(null)}>
          <div className="flex h-[90vh] w-[min(920px,100%)] flex-col overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div className="flex gap-1.5">
                {TEMPLATES.map((t) => (
                  <button key={t.id} type="button" onClick={() => { setPicked(t.id); preview(t.id); }} className={cn("h-9 rounded-lg px-3 text-sm font-bold", picked === t.id ? "bg-brand text-white" : "bg-[#f1f0eb] text-ink hover:bg-brand-mint")}>{t.name}</button>
                ))}
              </div>
              <button type="button" onClick={() => setPdf(null)} aria-label="Close preview" className="grid size-10 place-items-center rounded-full hover:bg-[#f1f0eb]"><X className="size-5" /></button>
            </div>
            <iframe src={pdf} title="Itinerary preview" className="w-full flex-1 bg-[#525659]" />
            <p className="border-t border-line px-4 py-2 text-xs text-muted">Preview only. Save the package to keep the design you chose.</p>
          </div>
        </div>
      )}
    </div>
  );
}
