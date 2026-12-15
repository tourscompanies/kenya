"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, FileDown, MapPin, Plus, X } from "@/lib/icons";
import { BRAND, LAYOUTS, SWATCHES, isHex, parseImages, toView, type ItineraryImages, type ItineraryView, type LayoutId } from "@/lib/itinerary-html/data";
import { PLACE_NAMES, customStop, findPlace, stopName } from "@/lib/itinerary-html/places";
import { KenyaRouteMap } from "@/components/itinerary/kenya-route-map";
import { ItineraryDocument } from "@/components/itinerary/itinerary-document";
import { cn } from "@/lib/utils";
import type { Meal } from "@/lib/types";

export type PickerCompany = { name: string; logo_url: string | null; phone: string | null; email: string | null; whatsapp: string | null; website: string | null; licence_verified: boolean };

const lines = (v: FormDataEntryValue | null) => String(v ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? null : Number(v));

/** The package form as it is right now (unsaved changes included), as an itinerary. */
export function readForm(form: HTMLFormElement, company: PickerCompany, colours: { primary: string; accent: string }, images: ItineraryImages, route: string[], mapChoice: MapChoice = "auto"): ItineraryView {
  const fd = new FormData(form);
  let itinerary: { day: number; title: string; text: string; stay?: string | null; meals?: Meal[] }[] = [];
  try {
    itinerary = (JSON.parse(String(fd.get("itineraryJson") || "[]")) as { title: string; text: string; stay?: string; meals?: Meal[] }[])
      .map((d, i) => ({ day: i + 1, title: d.title || `Day ${i + 1}`, text: d.text ?? "", stay: d.stay || null, meals: d.meals ?? [] }));
  } catch { /* keep empty */ }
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
    itinerary: itinerary.length ? itinerary : [{ day: 1, title: "Add your days in the day-by-day plan above", text: "Each day’s title and what happens appear here." }],
    inclusions: lines(fd.get("inclusions")),
    exclusions: lines(fd.get("exclusions")),
    good_to_know: lines(fd.get("goodToKnow")),
    cover_url: String(fd.get("coverUrl") || "") || null,
    gallery: lines(fd.get("gallery")),
    itinerary_primary: colours.primary,
    itinerary_accent: colours.accent,
    itinerary_images: images,
    itinerary_route: route,
    itinerary_map: mapChoice === "auto" ? null : mapChoice,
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
/** The package's photos (cover first, then the gallery) as typed in the form right now. */
function formPhotos(form: HTMLFormElement | null | undefined) {
  if (!form) return [];
  const fd = new FormData(form);
  return Array.from(new Set([String(fd.get("coverUrl") || ""), ...lines(fd.get("gallery"))].filter(Boolean)));
}

/** One spot in the itinerary and the photo that goes there ("Auto" = we choose). */
function PhotoSlot({ label, value, photos, onChange }: { label: string; value: string | null | undefined; photos: string[]; onChange: (u: string | null) => void }) {
  return (
    <div className="flex min-w-0 items-center gap-3 py-2">
      <p className="w-28 shrink-0 text-sm font-bold sm:w-36"><span className="line-clamp-2">{label}</span></p>
      <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
        <button type="button" onClick={() => onChange(null)} aria-pressed={!value} className={cn("grid h-12 w-14 shrink-0 place-items-center rounded-lg bg-sand text-xs font-bold ring-2 transition", !value ? "ring-brand-600" : "ring-transparent hover:ring-brand-300")}>Auto</button>
        {photos.map((u, i) => (
          <button key={u} type="button" onClick={() => onChange(u)} aria-pressed={value === u} aria-label={`Photo ${i + 1}`} className={cn("relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-sand ring-2 transition", value === u ? "ring-brand-600" : "ring-transparent hover:ring-brand-300")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails of the company's own uploads */}
            <img src={u} alt="" className="size-full object-cover" loading="lazy" />
            {value === u && <span className="absolute inset-x-0 bottom-0 bg-brand-700/90 text-[10px] font-bold text-white">Chosen</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export type MapChoice = "auto" | "kenya" | "world";
export type DesignState = { layout: LayoutId; primary: string; accent: string; images: ItineraryImages; route: string[]; map: MapChoice };

/** `copy` changes the wording for the public itinerary builder; `onDesignChange` reports the design choices. */
export function ItineraryTemplatePicker({ defaultValue, defaultPrimary, defaultAccent, defaultImages, defaultRoute, defaultMap, company, copy, onDesignChange, hideFullPreview, images: imagesProp, onImagesChange }: {
  defaultValue?: string | null; defaultPrimary?: string | null; defaultAccent?: string | null; defaultImages?: unknown; defaultRoute?: string[] | null; defaultMap?: string | null; company?: PickerCompany | null;
  copy?: { title?: string; intro?: string; photosHelp?: string; photosEmpty?: string; previewNote?: string };
  onDesignChange?: (d: DesignState) => void;
  hideFullPreview?: boolean;
  /** Optional: photo choices controlled from outside (the public builder sets them from its preview). */
  images?: ItineraryImages;
  onImagesChange?: (i: ItineraryImages) => void;
}) {
  const [ownImages, setOwnImages] = useState<ItineraryImages>(() => parseImages(defaultImages ?? null));
  const images = imagesProp ?? ownImages;
  const setImages = (fn: (x: ItineraryImages) => ItineraryImages) => { const next = fn(images); if (onImagesChange) onImagesChange(next); else setOwnImages(next); };
  const [placing, setPlacing] = useState<number | null>(null);
  const [mapChoice, setMapChoice] = useState<MapChoice>(defaultMap === "kenya" || defaultMap === "world" ? defaultMap : "auto");
  const [route, setRoute] = useState<string[]>(() => (defaultRoute ?? []).filter(Boolean));
  const [stopInput, setStopInput] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [picked, setPicked] = useState<LayoutId>(LAYOUTS.some((t) => t.id === defaultValue) ? (defaultValue as LayoutId) : "safari");
  const [primary, setPrimary] = useState(isHex(defaultPrimary) ? defaultPrimary : BRAND.primary);
  const [accent, setAccent] = useState(isHex(defaultAccent) ? defaultAccent : BRAND.accent);
  const [view, setView] = useState<ItineraryView | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const co: PickerCompany = company ?? { name: "Your company", logo_url: null, phone: null, email: null, whatsapp: null, website: null, licence_verified: false };
  const coKey = JSON.stringify(co);
  const custom = primary.toLowerCase() !== BRAND.primary.toLowerCase() || accent.toLowerCase() !== BRAND.accent.toLowerCase();

  const refresh = useCallback(() => {
    const form = ref.current?.closest("form");
    if (form) { setView(readForm(form, co, { primary, accent }, images, route, mapChoice)); setPhotos(formPhotos(form)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primary, accent, coKey, images, route, mapChoice]);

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
  const report = useRef(onDesignChange);
  report.current = onDesignChange;
  useEffect(() => { report.current?.({ layout: picked, primary, accent, images, route, map: mapChoice }); }, [picked, primary, accent, images, route, mapChoice]);
  const setDay = (i: number, u: string | null) => setImages((x) => { const days = [...(x.days ?? [])]; while (days.length <= i) days.push(null); days[i] = u; return { ...x, days }; });
  const addStop = () => {
    const raw = stopInput.trim();
    if (!raw) return;
    const known = findPlace(raw);
    if (route.length >= 20) return;
    // A place we don't know is added and then placed by tapping the map.
    if (!known) setPlacing(route.length);
    setRoute((r) => [...r, known ? known.names[0] : raw.replace(/\|/g, " ").slice(0, 60)]);
    setStopInput("");
  };
  const autoRoute = view && !view.route.custom ? view.route.path.map((i) => view.route.stops[i]?.name).filter(Boolean) : [];

  return (
    <div ref={ref} className="rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d] sm:p-6">
      <input type="hidden" name="itineraryTemplate" value={picked} />
      <input type="hidden" name="itineraryPrimary" value={custom ? primary : ""} />
      <input type="hidden" name="itineraryAccent" value={custom ? accent : ""} />
      <input type="hidden" name="itineraryImages" value={JSON.stringify(images)} />
      <input type="hidden" name="itineraryRoute" value={route.join("\n")} />
      <input type="hidden" name="itineraryMap" value={mapChoice === "auto" ? "" : mapChoice} />

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-extrabold"><FileDown className="size-5 text-brand" /> {copy?.title ?? "Itinerary design"}</h3>
          <p className="mt-1 max-w-xl text-sm text-muted">{copy?.intro ?? "Travellers can open this trip as a designed itinerary and save it as a PDF. Pick a layout and your colours; the previews use what you’ve typed above."}</p>
        </div>
        {!hideFullPreview && <button type="button" onClick={() => { refresh(); setOpen(true); }} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-800 px-5 text-sm font-bold text-white hover:bg-brand-900"><Eye className="size-4" /> Full preview</button>}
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

      {/* Photos: what goes where */}
      <div className="mb-5 rounded-2xl border border-sand-200 p-4">
        <h4 className="font-extrabold">Photos in the itinerary</h4>
        <p className="mb-2 text-xs text-muted">{copy?.photosHelp ?? "Choose which of this package’s photos goes on the cover, in the feature spot and on each day. “Auto” lets us pick. Add photos in the Cover photo and Gallery fields above."}</p>
        {photos.length === 0 ? <p className="rounded-xl bg-sand p-3 text-sm text-muted">{copy?.photosEmpty ?? "Add a cover photo or gallery photos to choose where they go."}</p> : (
          <div className="divide-y divide-dashed divide-sand-200">
            <PhotoSlot label="Cover" value={images.cover} photos={photos} onChange={(u) => setImages((x) => ({ ...x, cover: u }))} />
            <PhotoSlot label="Feature photo" value={images.feature} photos={photos} onChange={(u) => setImages((x) => ({ ...x, feature: u }))} />
            {(view?.plan ?? []).map((d, i) => <PhotoSlot key={i} label={`Day ${d.day} · ${d.title}`} value={images.days?.[i]} photos={photos} onChange={(u) => setDay(i, u)} />)}
          </div>
        )}
      </div>

      {/* Route on the map */}
      <div className={cn("mb-5 grid gap-4 rounded-2xl border p-4", placing !== null ? "border-accent-300 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]" : "border-sand-200 md:grid-cols-[minmax(0,1fr)_220px]")}>
        <div className="min-w-0">
          <h4 className="flex items-center gap-2 font-extrabold"><MapPin className="size-4 text-accent-500" /> Route on the map</h4>
          <p className="mb-3 text-xs text-muted">The itinerary shows your stops on a map of Kenya. Leave this empty and we find them in your day titles, or list the stops in order yourself. Not in the list? Type the name, add it and tap the map where it is.</p>
          <div role="radiogroup" aria-label="Map" className="mb-3 inline-flex rounded-full bg-sand p-1">
            {([["auto", "Auto"], ["kenya", "Kenya map"], ["world", "World map"]] as [MapChoice, string][]).map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={mapChoice === id} onClick={() => setMapChoice(id)}
                className={cn("h-9 rounded-full px-3.5 text-xs font-bold transition", mapChoice === id ? "bg-white text-brand-800 shadow-sm" : "text-muted hover:text-ink")}>{label}</button>
            ))}
          </div>
          {mapChoice === "auto" && view && <p className="-mt-1 mb-3 text-xs text-muted">Showing the {view.map === "world" ? "world map, because a stop is outside Kenya" : "Kenya map"}.</p>}
          {route.length > 0 ? (
            <ol className="mb-3 flex flex-wrap items-center gap-1.5">
              {route.map((r, i) => {
                const place = findPlace(r);
                const custom = r.includes("|");
                const label = stopName(r);
                return (
                  <li key={`${r}-${i}`} className="flex items-center gap-1.5">
                    {i > 0 && <span aria-hidden className="text-accent-500">→</span>}
                    <span className={cn("inline-flex h-9 items-center gap-1 rounded-full pl-3 pr-1 text-sm font-bold", placing === i ? "bg-accent-500 text-white" : place ? "bg-brand-50 text-brand-800" : "bg-accent-50 text-accent-700")}>
                      {custom && <MapPin className="size-3.5" aria-label="Your own place" />}
                      {i + 1}. {label}
                      {(!place || custom) && (
                        <button type="button" onClick={() => setPlacing(placing === i ? null : i)} className={cn("ml-1 h-7 rounded-full px-2.5 text-xs font-extrabold", placing === i ? "bg-white/20" : "bg-white text-accent-700 ring-1 ring-accent-200")}>
                          {placing === i ? "Cancel" : place ? "Move" : "Place on map"}
                        </button>
                      )}
                      <button type="button" onClick={() => { setRoute((x) => x.filter((_, k) => k !== i)); setPlacing(null); }} aria-label={`Remove ${label}`} className="grid size-7 place-items-center rounded-full hover:bg-white/60"><X className="size-3.5" /></button>
                    </span>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mb-3 rounded-xl bg-sand p-3 text-sm">
              {autoRoute.length ? <>Found in your days: <b>{autoRoute.join(" → ")}</b>. </> : "No Kenyan places found in your day titles yet. "}
              {autoRoute.length > 0 && <button type="button" onClick={() => setRoute(autoRoute)} className="font-bold text-brand-700 underline">Edit this route</button>}
            </p>
          )}
          {placing !== null && route[placing] ? (
            <p className="mb-2 rounded-xl bg-accent-50 px-3 py-2 text-sm font-semibold text-accent-800 ring-1 ring-accent-100">Tap the map where <b>{stopName(route[placing])}</b> is. You can zoom your screen in for more accuracy.</p>
          ) : route.some((r) => !findPlace(r)) && <p className="mb-2 text-xs font-semibold text-accent-700">Places in orange aren’t on the map yet: press “Place on map” and tap where they are.</p>}
          <div className="flex gap-2">
            <input list="itin-places" value={stopInput} onChange={(e) => setStopInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addStop(); } }} placeholder="Add a stop, e.g. Nanyuki or your lodge" className="h-11 min-w-0 flex-1 rounded-xl border border-sand-200 bg-white px-3 text-sm" aria-label="Add a stop" />
            <button type="button" onClick={addStop} className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-brand-800 px-4 text-sm font-bold text-white hover:bg-brand-900"><Plus className="size-4" /> Add</button>
            <datalist id="itin-places">{PLACE_NAMES.map((n) => <option key={n} value={n} />)}</datalist>
          </div>
          {route.length > 0 && <button type="button" onClick={() => setRoute([])} className="mt-2 text-xs font-bold text-muted underline">Clear and find stops automatically</button>}
        </div>
        <div className="itin overflow-hidden rounded-xl ring-1 ring-sand-200" style={{ "--brand": primary, "--accent": accent } as React.CSSProperties}>
          {view && (
            <KenyaRouteMap
              stops={view.route.stops}
              path={view.route.path}
              full={placing !== null || view.route.stops.length === 0}
              map={view.map}
              onPick={placing !== null ? (lat, lng) => { const i = placing; setRoute((r) => r.map((x, k) => (k === i ? customStop(stopName(x), lat, lng) : x))); setPlacing(null); } : undefined}
            />
          )}
        </div>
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
            <p className="mt-4 text-center text-sm text-muted">{copy?.previewNote ?? `Preview of “${name}”. Save the package to keep this design and colours.`}</p>
          </div>
        </div>
      )}
    </div>
  );
}
