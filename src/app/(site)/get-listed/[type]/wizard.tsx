"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, BedDouble, Building2, Car, Check, Clock, Compass, Eye, Globe, Mail, MapPin, Phone, Plane, Plus, ShieldCheck, Star, Users, X } from "@/lib/icons";
import { submitListing } from "@/app/actions/get-listed";
import { DAY_NAMES, DAYS, DESTINATIONS, HOTEL_STARS, emptyDraft, type Draft, type ListingType } from "@/lib/get-listed";
import { cn } from "@/lib/utils";
import { Breadcrumbs } from "@/components/site/breadcrumbs";

type County = { slug: string; name: string; id: number };
type Loc = { id: number; name: string; kind: string; county_id: number | null };
const icons = { compass: Compass, bed: BedDouble, car: Car, plane: Plane, users: Users };

const input = "h-11 w-full rounded-xl border border-[#dfe5de] bg-white px-3.5 text-sm outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10";
const label = "mb-1.5 block text-[13px] font-bold text-[#2c3e33]";

export function ListingWizard({ type, counties, locations, hotelTypes, signedIn, ownsCompany, defaultEmail, categories }: {
  type: ListingType; categories: { slug: string; name: string }[]; counties: County[]; locations: Loc[]; hotelTypes: string[]; signedIn: boolean; ownsCompany: { name: string } | null; defaultEmail: string;
}) {
  const key = `tck.get-listed.${type.slug}`;
  const [d, setD] = useState<Draft>(() => ({ ...emptyDraft(type), email: defaultEmail }));
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState<string | null>(null);
  const [needAuth, setNeedAuth] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [doneSlug, setDoneSlug] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const Icon = icons[type.icon];

  // restore and autosave the draft on this device
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setD((cur) => ({ ...cur, ...JSON.parse(raw) }));
      if (new URLSearchParams(location.search).get("step") === "preview" && raw) setStep(2);
    } catch {}
  }, [key]);
  useEffect(() => {
    const t = setTimeout(() => {
      try { localStorage.setItem(key, JSON.stringify(d)); setSavedAt(new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })); } catch {}
    }, 600);
    return () => clearTimeout(t);
  }, [d, key]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const county = counties.find((c) => c.slug === d.county);
  const areas = useMemo(() => locations.filter((l) => county && l.county_id === county.id).sort((a, b) => Number(a.kind === "sub_county") - Number(b.kind === "sub_county") || a.name.localeCompare(b.name)), [locations, county]);
  const area = locations.find((l) => String(l.id) === d.locationId);
  const catName = categories.find((c) => c.slug === d.categorySlug)?.name ?? type.title;
  const extraNames = (d.additionalCategorySlugs ?? []).flatMap((slug) => categories.filter((c) => c.slug === slug && slug !== d.categorySlug).map((c) => c.name));

  function validate(): string | null {
    if (d.name.trim().length < 2) return "Enter the business name.";
    if (!d.categorySlug) return "Choose what kind of business you run.";
    if (!d.county) return "Pick a county.";
    if (!d.locationId) return "Pick your town or area.";
    if (d.phone.trim().length < 7) return "Enter a phone number.";
    if (d.email && !/^\S+@\S+\.\S+$/.test(d.email)) return "Enter a valid email address.";
    if (d.website && !/^https?:\/\/\S+\.\S+/.test(d.website)) return "Enter the full website address, starting with https://";
    for (const day of DAYS) { const h = d.hours[day]; if (h && h.close <= h.open) return `${DAY_NAMES[day]}: closing time must be after opening time.`; }
    return null;
  }
  function preview() {
    const v = validate();
    setError(v);
    if (!v) { setStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else document.getElementById("form-error")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function submit() {
    if (!d.confirm) return setError("Tick the box to confirm you’re authorised to list this business.");
    setError(null);
    start(async () => {
      const r = await submitListing({ ...d, type: type.slug });
      if (r.ok) {
        try { localStorage.removeItem(key); } catch {}
        setDoneSlug(r.slug);
        setStep(3);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setError(r.error);
        setNeedAuth(!!r.needAuth);
      }
    });
  }
  const next = encodeURIComponent(`/get-listed/${type.slug}?step=preview`);

  return (
    <div className="bg-[#f3f6f3] pb-16">
      <div className="wrap pt-6">
        <Breadcrumbs className="mb-6" items={[{ href: "/get-listed", label: "Get listed" }, { label: type.title }]} />
        <div className="flex items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-mint text-brand"><Icon className="size-7" /></span>
          <div>
            <h1 className="text-[clamp(28px,3.4vw,42px)] font-extrabold leading-tight tracking-[-0.03em]">List your {type.short.toLowerCase()}</h1>
            <p className="text-muted">Takes about 4 minutes. Your draft saves automatically{savedAt ? ` (saved ${savedAt})` : ""}.</p>
          </div>
        </div>

        <ol className="mt-6 grid gap-2 sm:grid-cols-3">
          {["Your details", "Preview", "We review"].map((s, i) => {
            const n = i + 1;
            const active = step === n;
            const done = step > n;
            return (
              <li key={s} className={cn("flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-bold", active ? "border-brand bg-brand-mint text-brand" : done ? "border-line bg-white text-brand" : "border-line bg-white text-muted")}>
                <span className={cn("grid size-6 place-items-center rounded-full text-xs text-white", active || done ? "bg-brand" : "bg-[#c5cec7]")}>{done ? <Check className="size-3.5" /> : n}</span>
                Step {n} of 3 · {s}
              </li>
            );
          })}
        </ol>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 rounded-xl border border-line bg-white px-4 py-2.5 text-[13px] text-[#46564d]">
          {["Free to list", "Reviewed by our team", "Edit or hide it any time"].map((x) => <span key={x} className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-brand" />{x}</span>)}
        </div>

        {ownsCompany && step !== 3 && (
          <p className="mt-4 rounded-xl border border-[#f3dcaa] bg-[#fff8ea] p-4 text-sm">Your account already manages <strong>{ownsCompany.name}</strong>. One account can manage one business. <Link href="/dashboard/company" className="font-bold text-brand underline">Open your dashboard</Link> or sign in with a different account to list another.</p>
        )}

        {step === 1 && (
          <div className="mt-6 space-y-5">
            <Card title="Basics">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Business name *" className="md:col-span-2"><input className={input} value={d.name} onChange={(e) => set("name", e.target.value)} placeholder={type.hotel ? "e.g. Acacia Tented Camp" : "e.g. Savanna Trails Safaris Ltd"} maxLength={120} /></Field>
                {type.categoryChoices && (
                  <Field group label="Type of business *" className="md:col-span-2">
                    <div className="flex flex-wrap gap-2">
                      {type.categoryChoices.map((c) => <Chip key={c.slug} on={d.categorySlug === c.slug} onClick={() => setD((cur) => ({ ...cur, categorySlug: c.slug, additionalCategorySlugs: (cur.additionalCategorySlugs ?? []).filter((slug) => slug !== c.slug) }))}>{c.name}</Chip>)}
                    </div>
                  </Field>
                )}
                <Field group label="Additional business categories" className="md:col-span-2">
                  <p className="mb-2 text-xs text-muted">Select any other categories that apply. Your main listing type stays the same.</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {categories.filter((c) => c.slug !== d.categorySlug).map((c) => <label key={c.slug} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line p-2.5 text-sm">
                      <input type="checkbox" checked={(d.additionalCategorySlugs ?? []).includes(c.slug)} onChange={(e) => setD((cur) => ({ ...cur, additionalCategorySlugs: e.target.checked ? [...(cur.additionalCategorySlugs ?? []), c.slug] : (cur.additionalCategorySlugs ?? []).filter((slug) => slug !== c.slug) }))} className="size-4 accent-[#0d9482]" />
                      {c.name}
                    </label>)}
                  </div>
                </Field>
                {type.hotel && (
                  <>
                    <Field label="Property type"><select className={input} value={d.hotelType} onChange={(e) => set("hotelType", e.target.value)}>{hotelTypes.map((h) => <option key={h}>{h}</option>)}</select></Field>
                    <Field group label="Star rating (if classified)">
                      <div className="flex gap-1.5">
                        <Chip on={!d.stars} onClick={() => set("stars", "")}>Not rated</Chip>
                        {HOTEL_STARS.map((s) => <Chip key={s} on={d.stars === s} onClick={() => set("stars", s)}>{s}<Star className="size-3 fill-current" /></Chip>)}
                      </div>
                    </Field>
                  </>
                )}
                <Field label="Tagline" className="md:col-span-2" hint="One line travellers see under your name."><input className={input} value={d.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={160} placeholder={type.hotel ? "Tented camp on the edge of the Mara" : "Private safaris across Kenya since 2010"} /></Field>
                <Field label={`About your ${type.hotel ? "property" : "business"}`} className="md:col-span-2">
                  <textarea className={cn(input, "h-auto min-h-[130px] py-3")} value={d.description} onChange={(e) => set("description", e.target.value)} maxLength={5000} placeholder="What you offer, where you operate, what makes you different." />
                  <span className="mt-1 block text-right text-xs text-muted">{d.description.length}/5000</span>
                </Field>
              </div>
            </Card>

            <Card title="Location & contact">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="County *">
                  <select className={input} value={d.county} onChange={(e) => setD((x) => ({ ...x, county: e.target.value, locationId: "" }))}>
                    <option value="">Pick a county</option>
                    {counties.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  </select>
                </Field>
                <Field label="Town / area *">
                  <select className={input} value={d.locationId} onChange={(e) => set("locationId", e.target.value)} disabled={!county}>
                    <option value="">{county ? "Pick a town or area" : "Select a county first"}</option>
                    {areas.map((l) => <option key={l.id} value={l.id}>{l.name}{l.kind === "sub_county" ? " (sub-county)" : ""}</option>)}
                  </select>
                </Field>
                <Field label="Street address" className="md:col-span-2"><input className={input} value={d.address} onChange={(e) => set("address", e.target.value)} placeholder="Building, street, landmark" maxLength={240} /></Field>
                <Field label="Phone *"><input className={input} type="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} placeholder="07xx xxx xxx" /></Field>
                <Field label="WhatsApp number" hint="Leave blank if it’s the same mobile as your phone."><input className={input} type="tel" value={d.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="07xx xxx xxx" /></Field>
                <Field label="Business email"><input className={input} type="email" value={d.email} onChange={(e) => set("email", e.target.value)} placeholder="bookings@yourcompany.co.ke" /></Field>
                <Field label="Website"><input className={input} type="url" value={d.website} onChange={(e) => set("website", e.target.value)} placeholder="https://" /></Field>
              </div>
            </Card>

            <Card title="Branding">
              <p className="flex items-start gap-2 rounded-xl bg-[#f3f6f3] p-4 text-sm text-[#46564d]"><Building2 className="mt-0.5 size-4 shrink-0 text-brand" /> You’ll add your logo, cover photo and gallery from your dashboard after you submit. Keep filling in the rest of the form; your draft is saved.</p>
            </Card>

            <Card title="Services & amenities" text="Pick from the options below or add your own.">
              <TagPicker label="Services" options={type.services} value={d.services} onChange={(v) => set("services", v)} />
              <div className="mt-5" />
              <TagPicker label="Amenities & facilities" options={type.amenities} value={d.amenities} onChange={(v) => set("amenities", v)} />
              {type.destinations && (
                <>
                  <div className="mt-5" />
                  <TagPicker label="Destinations you cover" options={DESTINATIONS} value={d.destinations} onChange={(v) => set("destinations", v)} />
                </>
              )}
            </Card>

            <Card title="Licensing">
              <Field label="Tourism Regulatory Authority (TRA) licence number" hint="Optional. Our team may check it with the TRA before marking your licence as checked.">
                <input className={input} value={d.licenceNumber} onChange={(e) => set("licenceNumber", e.target.value)} maxLength={80} placeholder="e.g. TRA/TO/1234" />
              </Field>
            </Card>

            <Card title="Opening hours" text="Pick the time you open and close each day, or tick Closed.">
              <div className="divide-y divide-line">
                {DAYS.map((day) => {
                  const h = d.hours[day];
                  return (
                    <div key={day} className="flex flex-wrap items-center gap-3 py-2.5">
                      <span className="w-12 text-sm font-bold">{DAY_NAMES[day]}</span>
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[#0d9482]" checked={!h} onChange={(e) => set("hours", { ...d.hours, [day]: e.target.checked ? null : { open: "08:00", close: "17:00" } })} /> Closed</label>
                      {h && (
                        <span className="flex items-center gap-2 text-sm">
                          <input type="time" className={cn(input, "h-9 w-[120px]")} value={h.open} onChange={(e) => set("hours", { ...d.hours, [day]: { ...h, open: e.target.value } })} aria-label={`${DAY_NAMES[day]} opening time`} />
                          <span className="text-muted">to</span>
                          <input type="time" className={cn(input, "h-9 w-[120px]")} value={h.close} onChange={(e) => set("hours", { ...d.hours, [day]: { ...h, close: e.target.value } })} aria-label={`${DAY_NAMES[day]} closing time`} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              <button type="button" className="mt-3 text-sm font-bold text-brand hover:underline" onClick={() => set("hours", Object.fromEntries(DAYS.map((day) => [day, { open: "00:00", close: "23:59" }])))}>Open 24 hours, every day</button>
            </Card>

            {error && <p id="form-error" className="rounded-xl bg-accent-soft p-4 text-sm font-semibold text-[#b83300]" role="alert">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
              <Link href="/get-listed" className="text-sm font-bold text-muted hover:text-ink">Cancel</Link>
              <div className="flex gap-2">
                <button type="button" onClick={() => { try { localStorage.setItem(key, JSON.stringify(d)); setSavedAt(new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })); } catch {} }} className="h-11 rounded-xl border border-line px-5 text-sm font-bold hover:border-brand">Save draft</button>
                <button type="button" onClick={preview} className="flex h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-[#0b7b6c]"><Eye className="size-4" /> Preview listing</button>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            <div className="overflow-hidden rounded-[22px] border border-line bg-white">
              <div className="relative h-36 bg-[linear-gradient(135deg,#064b43,#0d9482)]">
                <span className="absolute right-4 top-4 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur">Preview</span>
              </div>
              <div className="-mt-10 px-6 pb-6">
                <span className="grid size-20 place-items-center rounded-2xl border-4 border-white bg-brand-mint text-brand shadow"><Icon className="size-9" /></span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.03em]">{d.name || "Your business name"}</h2>
                {d.tagline && <p className="text-muted">{d.tagline}</p>}
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
                  <MapPin className="size-4" /> {[area?.name, county && `${county.name} County`].filter(Boolean).join(", ")}
                  <span className="rounded-md bg-[#f0f4ee] px-2 py-0.5 text-xs font-bold text-[#4f6554]">{[catName, ...extraNames].join(", ")}</span>
                  {type.hotel && d.stars && <span className="flex text-[#f4b400]">{Array.from({ length: Number(d.stars) }, (_, i) => <Star key={i} className="size-4 fill-current" />)}</span>}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {d.phone && <span className="flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white"><Phone className="size-4" /> Call {d.phone}</span>}
                  {(d.whatsapp || /^(\+?254|0)[17]/.test(d.phone.replace(/\s/g, ""))) && <span className="flex h-10 items-center rounded-xl bg-[#25d366] px-4 text-sm font-bold text-white">WhatsApp</span>}
                </div>
                {d.description && <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-[#3f5146]">{d.description}</p>}
                {[["Services", d.services], ["Amenities", d.amenities], ["Destinations", d.destinations]].map(([t, list]) => (list as string[]).length > 0 && (
                  <div key={t as string} className="mt-5">
                    <h3 className="mb-2 font-extrabold">{t as string}</h3>
                    <div className="flex flex-wrap gap-1.5">{(list as string[]).map((x) => <span key={x} className="rounded-lg bg-[#f0f4ee] px-2.5 py-1 text-xs font-semibold text-[#4f6554]">{x}</span>)}</div>
                  </div>
                ))}
                <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                  <div className="space-y-1.5">
                    {d.email && <p className="flex items-center gap-2"><Mail className="size-4 text-brand" />{d.email}</p>}
                    {d.website && <p className="flex items-center gap-2 break-all"><Globe className="size-4 shrink-0 text-brand" />{d.website}</p>}
                    {d.address && <p className="flex items-center gap-2"><MapPin className="size-4 text-brand" />{d.address}</p>}
                    {d.licenceNumber && <p className="flex items-center gap-2"><BadgeCheck className="size-4 text-brand" />TRA licence {d.licenceNumber} (not yet checked)</p>}
                  </div>
                  <div>
                    <p className="mb-1 flex items-center gap-2 font-bold"><Clock className="size-4 text-brand" /> Opening hours</p>
                    {DAYS.map((day) => <p key={day} className="flex justify-between text-xs text-muted"><span>{DAY_NAMES[day]}</span><span>{d.hours[day] ? `${d.hours[day]!.open} – ${d.hours[day]!.close}` : "Closed"}</span></p>)}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:sticky lg:top-24">
              <div className="rounded-[22px] border border-line border-t-[5px] border-t-brand bg-white p-5">
                <h2 className="text-lg font-extrabold">Ready to submit?</h2>
                <p className="mt-1 text-sm text-muted">Our team reviews every listing, usually within 1–2 business days. You’ll be notified when it’s live.</p>
                <label className="mt-4 flex items-start gap-2.5 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-[#0d9482]" checked={d.confirm} onChange={(e) => set("confirm", e.target.checked)} /> I confirm I’m authorised to represent this business and the details are correct.</label>
                {error && <p className="mt-3 rounded-xl bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{error}</p>}
                {needAuth || !signedIn ? (
                  <div className="mt-4 space-y-2">
                    {!needAuth && <p className="rounded-xl bg-[#f3f6f3] p-3 text-xs text-[#46564d]">You’ll need a free account to submit, so you can manage your listing. Your draft is saved on this device.</p>}
                    <Link href={`/signup?type=company&next=${next}`} className="flex h-11 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white hover:bg-[#0b7b6c]">Create free account</Link>
                    <Link href={`/login?next=${next}`} className="flex h-11 items-center justify-center rounded-xl border border-line text-sm font-bold hover:border-brand">I have an account, sign in</Link>
                  </div>
                ) : (
                  <button type="button" disabled={pending || !!ownsCompany} onClick={submit} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-bold text-white hover:bg-[#d23b00] disabled:opacity-60">{pending ? "Submitting…" : <>Submit for review <ArrowRight className="size-4" /></>}</button>
                )}
                <button type="button" onClick={() => setStep(1)} className="mt-3 flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"><ArrowLeft className="size-4" /> Edit details</button>
              </div>
              <p className="px-2 text-xs text-muted">By submitting you agree to our terms. We never sell your information.</p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mx-auto mt-8 max-w-xl rounded-[22px] border border-line bg-white p-8 text-center">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-mint text-brand"><BadgeCheck className="size-9" /></span>
            <h2 className="mt-4 text-2xl font-extrabold">Thanks! Your listing is in review</h2>
            <p className="mt-2 text-muted">Our team will check {d.name || "your listing"} within 1–2 business days. Meanwhile you can add your logo, photos{type.hotel ? ", rooms" : ", packages"} and more from your dashboard.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link href="/dashboard/company/profile" className="flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white">Add logo & photos <ArrowRight className="size-4" /></Link>
              <Link href="/dashboard/company" className="flex h-11 items-center rounded-xl border border-line px-5 text-sm font-bold">Open dashboard</Link>
            </div>
            {doneSlug && <p className="mt-4 text-xs text-muted">Your page will be at /companies/{doneSlug} once approved.</p>}
          </div>
        )}
      </div>
    </div>
  );
}

function Card({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[22px] border border-line bg-white p-5 shadow-[0_4px_16px_#064b4306] md:p-7">
      <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand">{title}</h2>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** A label wrapping its input (so screen readers and taps work); chip groups use role="group" instead. */
function Field({ label: l, hint, className, children, group }: { label: string; hint?: string; className?: string; children: React.ReactNode; group?: boolean }) {
  const inner = (
    <>
      <span className={label}>{l}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </>
  );
  return group ? <div role="group" aria-label={l.replace(" *", "")} className={className}>{inner}</div> : <label className={cn("block", className)}>{inner}</label>;
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition", on ? "border-brand bg-brand text-white" : "border-[#dfe5de] bg-white text-[#2c3e33] hover:border-brand")}>
      {on && <Check className="size-3.5" />}{children}
    </button>
  );
}

function TagPicker({ label: l, options, value, onChange }: { label: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const [custom, setCustom] = useState("");
  const all = [...options, ...value.filter((v) => !options.includes(v))];
  const toggle = (x: string) => onChange(value.includes(x) ? value.filter((v) => v !== x) : [...value, x].slice(0, 40));
  const add = () => { const v = custom.trim(); if (v && !value.includes(v)) onChange([...value, v].slice(0, 40)); setCustom(""); };
  return (
    <div>
      <span className={label}>{l}</span>
      <div className="flex flex-wrap gap-2">
        {all.map((x) => <Chip key={x} on={value.includes(x)} onClick={() => toggle(x)}>{x}{value.includes(x) && !options.includes(x) && <X className="size-3" />}</Chip>)}
        <span className="flex items-center gap-1 rounded-full border border-dashed border-[#c9d3c9] bg-white pl-3 pr-1">
          <input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="Add your own" maxLength={60} className="w-28 bg-transparent py-1.5 text-[13px] outline-none" aria-label={`Add ${l.toLowerCase()}`} />
          <button type="button" onClick={add} className="grid size-7 place-items-center rounded-full bg-brand-mint text-brand" aria-label="Add"><Plus className="size-3.5" /></button>
        </span>
      </div>
    </div>
  );
}
