"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Eye, FileDown, ImagePlus, Images, Loader2, RefreshCw, Sparkles, Star, Trash2, UserRound, X, XCircle } from "@/lib/icons";
import { BRAND, LAYOUTS, type ItineraryImages, type ItineraryView, type LayoutId } from "@/lib/itinerary-html/data";
import { ItineraryDocument } from "@/components/itinerary/itinerary-document";
import { PrintPages } from "@/components/itinerary/print-pages";
import { DayPlanEditor } from "@/components/dashboard/day-plan-editor";
import { ChoicePicker } from "@/components/dashboard/choice-picker";
import { ItineraryTemplatePicker, readForm, type DesignState, type PickerCompany } from "@/components/dashboard/itinerary-template-picker";
import { PACKAGE_EXCLUSION_GROUPS, PACKAGE_INCLUSION_GROUPS } from "@/lib/choices";
import type { ItineraryDay } from "@/lib/types";
import { cn } from "@/lib/utils";

/*
 * Public itinerary builder. Everything stays in this browser tab: photos are read on the device and never
 * uploaded, nothing is saved, and closing or reloading the page starts afresh. "Download PDF" lays the
 * itinerary out as A4 pages (print-pages.tsx) and opens the browser's Save as PDF.
 */

type Start = {
  title: string; destination: string; travelStyle: string; durationDays: string; durationNights: string; priceFrom: string; groupSizeMax: string;
  summary: string; highlights: string; goodToKnow: string; inclusions: string[]; exclusions: string[]; days: ItineraryDay[];
  companyName: string; phone: string; email: string; whatsapp: string; website: string; preparedFor: string; photos: string[];
};
const EMPTY: Start = {
  title: "", destination: "", travelStyle: "Wildlife Safari", durationDays: "3", durationNights: "2", priceFrom: "", groupSizeMax: "",
  summary: "", highlights: "", goodToKnow: "", inclusions: [], exclusions: [], days: [], companyName: "", phone: "", email: "", whatsapp: "", website: "", preparedFor: "", photos: [],
};
const EXAMPLE: Start = {
  title: "Mount Kenya & Samburu Safari", destination: "Samburu", travelStyle: "Wildlife Safari", durationDays: "4", durationNights: "3", priceFrom: "95000", groupSizeMax: "6",
  summary: "Drive north from Nairobi past Mount Kenya to Nanyuki, then on to the dry country of Samburu for the Special Five: Grevy’s zebra, reticulated giraffe, Somali ostrich, gerenuk and beisa oryx.",
  highlights: "Game drives along the Ewaso Nyiro river\nCross the equator at Nanyuki\nViews of Mount Kenya", goodToKnow: "Bring a warm layer for early mornings\nPark fees are paid in cash or by card at the gate",
  inclusions: ["Transport in a safari vehicle", "Professional driver-guide", "Park entrance fees", "Accommodation", "Bottled water"],
  exclusions: ["International flights", "Visa fees", "Tips and gratuities"],
  days: [
    { day: 1, title: "Nairobi to Nanyuki", text: "Leave Nairobi after breakfast and drive north past the slopes of Mount Kenya to Nanyuki on the equator.", stay: "Nanyuki", meals: ["lunch", "dinner"] },
    { day: 2, title: "Nanyuki to Samburu", text: "Continue north through Isiolo to Samburu National Reserve in time for an afternoon game drive.", stay: "Samburu", meals: ["breakfast", "lunch", "dinner"] },
    { day: 3, title: "Full day in Samburu", text: "Morning and afternoon drives along the Ewaso Nyiro river looking for elephants, leopards and the Special Five.", stay: "Samburu", meals: ["breakfast", "lunch", "dinner"] },
    { day: 4, title: "Return to Nairobi", text: "An early game drive, then the road back to Nairobi, arriving in the late afternoon.", meals: ["breakfast"] },
  ],
  companyName: "Your company name", phone: "", email: "", whatsapp: "", website: "", preparedFor: "",
  photos: ["/itinerary/savanna.svg", "/itinerary/wildlife.svg", "/itinerary/camp.svg"],
};
const STYLES = ["Wildlife Safari", "Beach Holiday", "Mountain Climbing", "Cultural Tour", "Honeymoon", "Family Holiday", "Birdwatching", "Adventure", "City Tour", "Road Trip"];
const MAX_PHOTOS = 12;

/** Shrinks a photo on the device (longest side 1600px) and returns an in-memory address for it. */
async function readPhoto(file: File): Promise<string> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.86));
    return URL.createObjectURL(blob ?? file);
  } catch {
    return URL.createObjectURL(file);
  }
}

/** Reads a logo on the device onto a white square (longest side 400px), so it shows on a white background. */
async function readLogo(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 400 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const side = Math.max(w, h) + 24;
  const c = document.createElement("canvas");
  c.width = side; c.height = side;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, side, side);
  g.drawImage(bmp, (side - w) / 2, (side - h) / 2, w, h);
  bmp.close?.();
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  return URL.createObjectURL(blob ?? file);
}

export function ItineraryBuilder() {
  const [start, setStart] = useState<Start>(EMPTY);
  const [round, setRound] = useState(0); // remounts the form for "Start again" / "Fill with an example"
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<ItineraryView | null>(null);
  const [design, setDesign] = useState<DesignState>({ layout: "safari", primary: BRAND.primary, accent: BRAND.accent, images: {}, route: [], map: "auto" });
  const [company, setCompany] = useState<PickerCompany>({ name: "", logo_url: null, phone: null, email: null, whatsapp: null, website: null, licence_verified: false });
  const [preparedFor, setPreparedFor] = useState("");
  const [sheet, setSheet] = useState(false);
  const [images, setImages] = useState<ItineraryImages>({});
  const [logo, setLogo] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const slotInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const pendingSlot = useRef<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const blobs = useRef(new Set<string>());

  // Free in-memory photos when leaving the page.
  useEffect(() => () => blobs.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const readCompany = useCallback(() => {
    const f = form.current;
    if (!f) return;
    const fd = new FormData(f);
    const g = (k: string) => String(fd.get(k) || "").trim() || null;
    setCompany((c) => ({ ...c, name: g("companyName") ?? "", phone: g("phone"), email: g("email"), whatsapp: g("whatsapp"), website: g("website"), licence_verified: false }));
    setPreparedFor(g("preparedFor") ?? "");
  }, []);

  const refresh = useCallback(() => {
    const f = form.current;
    if (!f) return;
    const co = { ...company, name: company.name || "Your company", logo_url: logo };
    const v = readForm(f, co, { primary: design.primary, accent: design.accent }, images, design.route, design.map);
    setView({ ...v, preparedFor: preparedFor || null, url: typeof window !== "undefined" ? window.location.href : v.url });
  }, [company, design, preparedFor, images, logo]);

  useEffect(() => { refresh(); }, [refresh, photos, round]);
  // Tell the design step that the photos changed, so its photo choices update.
  useEffect(() => { form.current?.dispatchEvent(new Event("input", { bubbles: true })); }, [photos]);

  useEffect(() => {
    const f = form.current;
    if (!f) return;
    let t: ReturnType<typeof setTimeout>;
    const on = () => { clearTimeout(t); t = setTimeout(() => { readCompany(); refresh(); }, 300); };
    f.addEventListener("input", on); f.addEventListener("change", on);
    return () => { clearTimeout(t); f.removeEventListener("input", on); f.removeEventListener("change", on); };
  }, [readCompany, refresh, round]);

  const addFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, MAX_PHOTOS - photos.length);
    if (!list.length) return;
    setBusy(true);
    const urls = await Promise.all(list.map(readPhoto));
    urls.forEach((u) => blobs.current.add(u));
    setPhotos((p) => [...p, ...urls]);
    setBusy(false);
  };
  const removePhoto = (u: string) => {
    setPhotos((p) => p.filter((x) => x !== u));
    setImages((x) => ({ cover: x.cover === u ? null : x.cover, feature: x.feature === u ? null : x.feature, days: (x.days ?? []).map((d) => (d === u ? null : d)) }));
    if (blobs.current.has(u)) { URL.revokeObjectURL(u); blobs.current.delete(u); }
  };
  const makeCover = (u: string) => setPhotos((p) => [u, ...p.filter((x) => x !== u)]);
  const flash = (m: string) => { setNote(m); setTimeout(() => setNote(null), 3500); };

  /** Clicking a photo in the preview: upload a picture for exactly that spot. */
  const pickForSlot = (e: React.MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-slot]");
    if (!el) return;
    e.preventDefault();
    pendingSlot.current = el.dataset.slot ?? null;
    slotInput.current?.click();
  };
  const uploadForSlot = async (file: File | undefined) => {
    const slot = pendingSlot.current;
    pendingSlot.current = null;
    if (!file || !slot) return;
    if (photos.length >= MAX_PHOTOS) return flash(`You can add up to ${MAX_PHOTOS} photos. Remove one in step 3 first.`);
    setBusy(true);
    const url = await readPhoto(file);
    blobs.current.add(url);
    setPhotos((p) => [...p, url]);
    setImages((x) => {
      if (slot === "cover") return { ...x, cover: url };
      if (slot === "feature") return { ...x, feature: url };
      const i = Number(slot.replace("day-", ""));
      const days = [...(x.days ?? [])];
      while (days.length <= i) days.push(null);
      days[i] = url;
      return { ...x, days };
    });
    setBusy(false);
    flash(slot === "cover" ? "Cover photo changed" : slot === "feature" ? "Feature photo changed" : `Photo for day ${Number(slot.replace("day-", "")) + 1} changed`);
  };
  const addLogo = async (file: File | undefined) => {
    if (!file) return;
    if (logo) { URL.revokeObjectURL(logo); blobs.current.delete(logo); }
    const url = await readLogo(file).catch(() => URL.createObjectURL(file));
    blobs.current.add(url);
    setLogo(url);
  };

  const restart = (to: Start) => {
    blobs.current.forEach((u) => URL.revokeObjectURL(u));
    blobs.current.clear();
    setStart(to);
    setPhotos(to.photos);
    setCompany((c) => ({ ...c, name: to.companyName, phone: null, email: null, whatsapp: null, website: null }));
    setPreparedFor("");
    setImages({});
    setLogo(null);
    setRound((r) => r + 1);
    document.getElementById("builder")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const download = () => { setSheet(false); refresh(); setTimeout(() => window.print(), 80); };
  const layoutName = LAYOUTS.find((l) => l.id === design.layout)?.name;
  const field = "mt-1.5 h-12 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-[15px] outline-none transition focus:border-brand focus:shadow-[0_0_0_4px_#0d948222]";
  const area = "mt-1.5 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-3 text-[15px] leading-relaxed outline-none transition focus:border-brand focus:shadow-[0_0_0_4px_#0d948222]";
  const label = "block text-sm font-bold text-ink";

  return (
    <div id="builder" className="scroll-mt-24">
      {/* Start bar */}
      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-sand-200 sm:p-4">
        <p className="mr-auto flex items-center gap-2 text-sm text-muted"><Sparkles className="size-4 shrink-0 text-accent-500" /> Nothing is saved. Closing or reloading this page starts afresh, so download your PDF when you’re done.</p>
        <button type="button" onClick={() => restart(EXAMPLE)} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-50 px-4 text-sm font-bold text-brand-800 hover:bg-brand-100"><Sparkles className="size-4" /> Fill with an example</button>
        <button type="button" onClick={() => restart(EMPTY)} className="inline-flex h-11 items-center gap-2 rounded-full bg-sand px-4 text-sm font-bold text-ink hover:bg-sand-200"><RefreshCw className="size-4" /> Start again</button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px] xl:grid-cols-[minmax(0,1fr)_480px]">
        <form key={round} ref={form} onSubmit={(e) => e.preventDefault()} className="min-w-0 space-y-5" autoComplete="off">
          <input type="hidden" name="coverUrl" value={photos[0] ?? ""} />
          <input type="hidden" name="gallery" value={photos.slice(1).join("\n")} />

          <Step n={1} title="Trip basics" text="The name, place and length of the trip.">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={cn(label, "sm:col-span-2")}>Trip title<input name="title" defaultValue={start.title} maxLength={120} className={field} placeholder="e.g. 7-day Maasai Mara & Amboseli Safari" /></label>
              <label className={label}>Main destination<input name="destination" defaultValue={start.destination} maxLength={80} className={field} placeholder="e.g. Maasai Mara" /></label>
              <label className={label}>Type of trip
                <select name="travelStyle" defaultValue={start.travelStyle} className={field}>{STYLES.map((s) => <option key={s}>{s}</option>)}</select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={label}>Days<input name="durationDays" type="number" inputMode="numeric" min={1} max={30} defaultValue={start.durationDays} className={field} /></label>
                <label className={label}>Nights<input name="durationNights" type="number" inputMode="numeric" min={0} max={29} defaultValue={start.durationNights} className={field} /></label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className={label}>Price from (KSh)<input name="priceFrom" type="number" inputMode="numeric" min={0} defaultValue={start.priceFrom} className={field} placeholder="Optional" /></label>
                <label className={label}>Max group<input name="groupSizeMax" type="number" inputMode="numeric" min={1} defaultValue={start.groupSizeMax} className={field} placeholder="Optional" /></label>
              </div>
              <label className={cn(label, "sm:col-span-2")}>Short summary<textarea name="summary" defaultValue={start.summary} rows={3} maxLength={500} className={area} placeholder="One or two sentences about the trip." /></label>
              <label className={cn(label, "sm:col-span-2")}>Highlights <span className="font-normal text-muted">(one per line)</span><textarea name="highlights" defaultValue={start.highlights} rows={3} className={area} placeholder={"Big Five game drives\nSundowner on the plains"} /></label>
            </div>
          </Step>

          <Step n={2} title="Day-by-day plan" text="Add as many days as you need, with stays and meals.">
            <DayPlanEditor key={`days-${round}`} defaultValue={start.days} />
          </Step>

          <Step n={3} title="Photos" text={`Add up to ${MAX_PHOTOS} photos. They stay on your device and are never uploaded.`}>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); void addFiles(e.dataTransfer.files); }}
              className="rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/40 p-4 text-center sm:p-6"
            >
              <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ""; }} />
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-brand-600 ring-1 ring-brand-100">{busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}</span>
              <p className="mt-3 font-bold">Add your trip photos</p>
              <p className="text-sm text-muted">JPG, PNG or WebP. The first photo is the cover.</p>
              <button type="button" onClick={() => fileInput.current?.click()} disabled={photos.length >= MAX_PHOTOS || busy} className="mt-3 inline-flex h-11 items-center gap-2 rounded-full bg-brand-800 px-5 text-sm font-bold text-white hover:bg-brand-900 disabled:opacity-50"><Images className="size-4" /> Choose photos</button>
            </div>
            {photos.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photos.map((u, i) => (
                  <li key={u} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-sand ring-1 ring-sand-200">
                    {/* eslint-disable-next-line @next/next/no-img-element -- in-browser photo preview */}
                    <img src={u} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                    {i === 0 ? <span className="absolute left-1.5 top-1.5 rounded-full bg-accent-500 px-2 py-0.5 text-[11px] font-bold text-white">Cover</span> : (
                      <button type="button" onClick={() => makeCover(u)} aria-label={`Make photo ${i + 1} the cover`} className="absolute left-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-white/90 text-accent-600 shadow"><Star className="size-4" /></button>
                    )}
                    <button type="button" onClick={() => removePhoto(u)} aria-label={`Remove photo ${i + 1}`} className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-full bg-white/90 text-ink shadow hover:text-red-600"><Trash2 className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </Step>

          <Step n={4} title="What’s included" text="Tick what the price covers and what it doesn’t.">
            <div className="space-y-4">
              <ChoicePicker key={`inc-${round}`} name="inclusions" title="Included" icon={CheckCircle2} groups={PACKAGE_INCLUSION_GROUPS} defaultValue={start.inclusions} compact customLabel="Add inclusion" customPlaceholder="e.g. Hot-air balloon safari" />
              <ChoicePicker key={`exc-${round}`} name="exclusions" title="Not included" icon={XCircle} groups={PACKAGE_EXCLUSION_GROUPS} defaultValue={start.exclusions} compact customFirst customLabel="Add your own “not included” items" customPlaceholder="e.g. Camera fees, Visa, Tips" />
              <label className={label}>Good to know <span className="font-normal text-muted">(one per line)</span><textarea name="goodToKnow" defaultValue={start.goodToKnow} rows={3} className={area} placeholder={"Bring binoculars\nPrices are per person sharing"} /></label>
            </div>
          </Step>

          <Step n={5} title="Your details" text="Your logo and contacts appear on the itinerary. All optional.">
            <div className="mb-4 flex flex-wrap items-center gap-4 rounded-2xl bg-sand/60 p-4 ring-1 ring-sand-200">
              <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-white shadow-[0_4px_14px_-6px_rgb(0_0_0/0.3)] ring-1 ring-sand-200">
                {/* eslint-disable-next-line @next/next/no-img-element -- in-browser logo preview */}
                {logo ? <img src={logo} alt="Your logo" className="size-full object-contain p-1.5" /> : <ImagePlus className="size-7 text-brand-300" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">Company logo</p>
                <p className="text-sm text-muted">Shown on a white circle at the top of the itinerary. PNG or JPG, square works best.</p>
                <input ref={logoInput} type="file" accept="image/*" hidden onChange={(e) => { void addLogo(e.target.files?.[0]); e.target.value = ""; }} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => logoInput.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-800 px-4 text-sm font-bold text-white hover:bg-brand-900"><ImagePlus className="size-4" /> {logo ? "Change logo" : "Upload logo"}</button>
                  {logo && <button type="button" onClick={() => { URL.revokeObjectURL(logo); blobs.current.delete(logo); setLogo(null); }} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold ring-1 ring-sand-200 hover:text-red-600"><Trash2 className="size-4" /> Remove</button>}
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={label}><span className="flex items-center gap-1.5"><UserRound className="size-4 text-brand-600" /> Company or your name</span><input name="companyName" defaultValue={start.companyName} maxLength={80} className={field} placeholder="e.g. Savanna Trails" /></label>
              <label className={label}>Prepared for<input name="preparedFor" defaultValue={start.preparedFor} maxLength={80} className={field} placeholder="e.g. The Otieno family" /></label>
              <label className={label}>Phone<input name="phone" type="tel" inputMode="tel" defaultValue={start.phone} maxLength={30} className={field} placeholder="+254…" /></label>
              <label className={label}>WhatsApp<input name="whatsapp" type="tel" inputMode="tel" defaultValue={start.whatsapp} maxLength={30} className={field} placeholder="+254…" /></label>
              <label className={label}>Email<input name="email" type="email" inputMode="email" defaultValue={start.email} maxLength={120} className={field} placeholder="you@example.com" /></label>
              <label className={label}>Website<input name="website" type="url" inputMode="url" defaultValue={start.website} maxLength={200} className={field} placeholder="https://" /></label>
            </div>
          </Step>

          <Step n={6} title="Design, colours, photos & map" text="Pick one of 10 designs, your colours, which photo goes where and the route on the map.">
            <ItineraryTemplatePicker
              key={`design-${round}`}
              company={{ ...company, name: company.name || "Your company" }}
              onDesignChange={setDesign}
              images={images}
              onImagesChange={setImages}
              hideFullPreview
              copy={{
                title: "Design",
                intro: "Pick a layout and colours. Every preview uses what you’ve typed above.",
                photosHelp: "Choose which photo goes on the cover, in the feature spot and on each day. “Auto” lets us pick.",
                photosEmpty: "Add photos in step 3 to choose where they go.",
              }}
            />
          </Step>

          <div className="rounded-2xl bg-[linear-gradient(135deg,#0b7b6c,#064a42)] p-5 text-white sm:p-6">
            <p className="text-lg font-extrabold">Your itinerary is ready to download</p>
            <p className="mt-1 text-sm text-white/80">In the print window choose “Save as PDF”, and keep “Background graphics” on for full colour.</p>
            <button type="button" onClick={download} className="mt-4 inline-flex h-12 items-center gap-2 rounded-full bg-accent-500 px-6 font-bold text-white shadow-[0_12px_26px_-12px_#ef4300] hover:bg-accent-600"><FileDown className="size-5" /> Download PDF</button>
          </div>
        </form>

        {/* Live preview (sticky on large screens) */}
        <aside className="hidden lg:block">
          <div className="sticky top-[calc(var(--site-header-height)+16px)]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-sm font-bold">Live preview <span className="font-normal text-muted">· {layoutName}</span></p>
              <button type="button" onClick={download} className="inline-flex h-11 items-center gap-2 rounded-full bg-accent-500 px-5 text-sm font-bold text-white shadow-[0_10px_22px_-12px_#ef4300] hover:bg-accent-600"><FileDown className="size-4" /> Download PDF</button>
            </div>
            <p className="mb-2 text-xs font-semibold text-muted">Tip: click any photo in the preview to upload a new one for that spot.</p>
            <Preview view={view} layout={design.layout} onPick={pickForSlot} />
          </div>
        </aside>
      </div>

      {/* The document the PDF is made from (kept off screen) */}
      <div aria-hidden className="pointer-events-none fixed left-[-99999px] top-0 w-[880px]">
        {view && <ItineraryDocument v={view} layout={design.layout} print />}
      </div>
      <PrintPages />
      <input ref={slotInput} type="file" accept="image/*" hidden onChange={(e) => { void uploadForSlot(e.target.files?.[0]); e.target.value = ""; }} />
      {note && <p role="status" className="fixed bottom-24 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-lg lg:bottom-8">{note}</p>}

      {/* Phone: preview sheet and action bar */}
      {sheet && view && (
        <div className="fixed inset-0 z-[70] flex flex-col bg-ink/70 backdrop-blur-sm lg:hidden" role="dialog" aria-modal="true" aria-label="Itinerary preview">
          <div className="flex items-center justify-between gap-2 bg-white px-4 py-3">
            <p className="text-sm font-bold">Preview · <span className="font-normal text-muted">{layoutName}</span></p>
            <button type="button" onClick={() => setSheet(false)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-sand px-4 text-sm font-bold"><X className="size-4" /> Close</button>
          </div>
          <p className="bg-accent-50 px-4 py-2 text-center text-xs font-semibold text-accent-800">Tap any photo to change it</p>
          <div className="builder-pick flex-1 overflow-y-auto bg-sand" onClick={pickForSlot}><ItineraryDocument v={view} layout={design.layout} /></div>
        </div>
      )}
      <div data-bottom-cta className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 px-3 pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl gap-2">
          <button type="button" onClick={() => { refresh(); setSheet(true); }} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand-50 font-bold text-brand-800"><Eye className="size-5" /> Preview</button>
          <button type="button" onClick={download} className="inline-flex h-12 flex-[1.4] items-center justify-center gap-2 rounded-full bg-accent-500 font-bold text-white shadow-[0_10px_22px_-12px_#ef4300]"><FileDown className="size-5" /> Download PDF</button>
        </div>
      </div>
    </div>
  );
}

function Step({ n, title, text, children }: { n: number; title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] bg-white p-4 ring-1 ring-sand-200 sm:p-6" aria-labelledby={`step-${n}`}>
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[linear-gradient(145deg,#12a892,#0b7b6c)] text-base font-extrabold text-white shadow-[0_8px_18px_-10px_#0b7b6c]">{n}</span>
        <div>
          <h2 id={`step-${n}`} className="text-lg font-extrabold leading-tight sm:text-xl">{title}</h2>
          <p className="text-sm text-muted">{text}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

/** The itinerary scaled to fit the preview column. */
function Preview({ view, layout, onPick }: { view: ItineraryView | null; layout: LayoutId; onPick: (e: React.MouseEvent) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const doc = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [h, setH] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      if (box.current) setScale(box.current.clientWidth / 880);
      if (doc.current) setH(doc.current.scrollHeight);
    });
    if (box.current) ro.observe(box.current);
    if (doc.current) ro.observe(doc.current);
    return () => ro.disconnect();
  }, [view]);
  return (
    <div ref={box} className="max-h-[calc(100dvh-var(--site-header-height)-90px)] overflow-y-auto overflow-x-hidden rounded-2xl bg-sand shadow-[0_24px_60px_-30px_#064a4266] ring-1 ring-sand-200 [scrollbar-width:thin]">
      <div style={{ height: h * scale }}>
        <div ref={doc} onClick={onPick} className="builder-pick w-[880px] origin-top-left" style={{ transform: `scale(${scale})` }}>
          {view ? <ItineraryDocument v={view} layout={layout} /> : <div className="grid h-[900px] place-items-center text-muted"><Loader2 className="size-8 animate-spin" /></div>}
        </div>
      </div>
    </div>
  );
}
