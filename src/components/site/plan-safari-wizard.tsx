"use client";

import { useState, useTransition } from "react";
import { sendContactMessage, type ContactState } from "@/app/actions/contact";
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2 } from "@/lib/icons";

const journeyOptions = ["Wildlife safari", "Safari and beach", "Family holiday", "Honeymoon", "Culture and people", "Adventure", "Solo trip", "Help me choose"];
const destinationOptions = ["Maasai Mara", "Amboseli", "Tsavo", "Samburu", "Laikipia", "Lake Nakuru", "Kenya coast", "Other Kenya destinations", "Tanzania", "Uganda", "Rwanda", "Open to ideas"];
const styleOptions = ["Private guided safari", "Small group safari", "Luxury lodge", "Mid-range lodge", "Camping safari", "Fly-in safari", "Family-friendly", "Bush and beach", "Walking or cultural experience", "Open to ideas"];
const durations = ["3–5 nights", "6–8 nights", "9–12 nights", "13+ nights", "Not sure yet"];
const budgets = ["Under $1,000 per person", "$1,000–$2,500 per person", "$2,500–$5,000 per person", "$5,000–$10,000 per person", "$10,000+ per person", "Flexible / need advice"];
const steps = ["Your trip", "Destinations", "Safari style", "Travel dates", "Group & budget", "Your details"];
const field = "h-12 w-full rounded-xl border border-line bg-[#f8faf9] px-4 text-sm outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10";

type State = { journey: string[]; destinations: string[]; styles: string[]; dateMode: "exact" | "flexible"; startDate: string; endDate: string; months: string[]; duration: string; party: string; adults: number; children: number; budget: string; name: string; email: string; phone: string; country: string; notes: string };
const initial: State = { journey: [], destinations: [], styles: [], dateMode: "flexible", startDate: "", endDate: "", months: [], duration: "", party: "Couple", adults: 2, children: 0, budget: "", name: "", email: "", phone: "", country: "", notes: "" };

export function PlanSafariWizard({ preferred }: { preferred?: { name: string; slug: string } }) {
  const [data, setData] = useState<State>(initial);
  const [step, setStep] = useState(0);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<ContactState>();
  const [pending, start] = useTransition();
  const update = <K extends keyof State>(key: K, value: State[K]) => setData((d) => ({ ...d, [key]: value }));
  const toggle = (key: "journey" | "destinations" | "styles" | "months", value: string) => update(key, data[key].includes(value) ? data[key].filter((x) => x !== value) : [...data[key], value]);
  const message = [
    "Custom safari plan request",
    preferred ? `Preferred business: ${preferred.name} (profile: /companies/${preferred.slug})` : "",
    `Trip interests: ${data.journey.join(", ") || "Not selected"}`,
    `Destinations: ${data.destinations.join(", ") || "Not selected"}`,
    `Safari styles: ${data.styles.join(", ") || "Not selected"}`,
    `Dates: ${data.dateMode === "exact" ? `${data.startDate || "Not set"} to ${data.endDate || "Not set"}` : `${data.months.join(", ") || "Flexible dates"}; ${data.duration || "duration not set"}`}`,
    `Party: ${data.party}; ${data.adults} adult(s); ${data.children} child(ren)`,
    `Country of residence: ${data.country || "Not provided"}`,
    `Budget: ${data.budget || "Not selected"}`,
    data.notes ? `Extra details: ${data.notes}` : "",
  ].filter(Boolean).join("\n");
  const canContinue = step === 0 ? data.journey.length > 0 : step === 1 ? data.destinations.length > 0 : step === 2 ? data.styles.length > 0 : step === 3 ? (data.dateMode === "exact" ? !!data.startDate && !!data.endDate && data.endDate >= data.startDate : !!data.duration) : step === 4 ? !!data.budget && data.adults > 0 : true;

  function submit(form: HTMLFormElement) {
    const fd = new FormData(form);
    fd.set("message", message);
    fd.set("subject", "Custom safari plan request");
    fd.set("topic", "general");
    start(async () => {
      const result = await sendContactMessage(undefined, fd);
      if (result?.ok) setSent(true);
      else setError(result);
    });
  }

  const options = (values: string[], selected: string[], onClick: (v: string) => void) => (
    <div className="grid gap-2 sm:grid-cols-2">
      {values.map((value) => <button type="button" key={value} aria-pressed={selected.includes(value)} onClick={() => onClick(value)} className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${selected.includes(value) ? "border-brand bg-brand-mint text-brand ring-2 ring-brand/15" : "border-line bg-white hover:border-brand/50"}`}>{value}</button>)}
    </div>
  );

  if (sent) return <div className="mx-auto max-w-2xl rounded-3xl bg-white p-8 text-center shadow-[0_20px_60px_-36px_#0b2a1c59] ring-1 ring-line sm:p-12" role="status"><CheckCircle2 className="mx-auto size-14 text-brand"/><h2 className="mt-4 text-2xl font-extrabold">Your safari request is in</h2><p className="mt-2 text-sm text-muted">We’ve sent a copy to your email. Our team will review your ideas and reply with next steps. No payment has been taken.</p></div>;

  return <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl bg-white shadow-[0_20px_60px_-36px_#0b2a1c59] ring-1 ring-line">
    <div className="border-b border-line px-5 py-5 sm:px-8">
      {preferred && <div className="mb-4 rounded-xl bg-brand-mint px-4 py-3 text-sm text-brand-deep"><strong>Preferred business: {preferred.name}</strong><p className="mt-1 text-xs">Our directory team will receive your request and help you with next steps.</p></div>}
      <div className="mb-3 flex items-center justify-between gap-3 text-xs font-bold text-muted"><span>STEP {step + 1} OF {steps.length}</span><span>{steps[step]}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-[#edf2ef]"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
    </div>
    <form onSubmit={(e) => { e.preventDefault(); if (step < steps.length - 1) { setStep(step + 1); return; } submit(e.currentTarget); }} className="px-5 py-6 sm:px-8 sm:py-8">
      <div className="min-h-[330px]">
        {step === 0 && <><h2 className="mb-1 text-xl font-extrabold">What kind of trip are you dreaming about?</h2><p className="mb-5 text-sm text-muted">Choose all that sound right.</p>{options(journeyOptions, data.journey, (v) => toggle("journey", v))}</>}
        {step === 1 && <><h2 className="mb-1 text-xl font-extrabold">Where would you like to go?</h2><p className="mb-5 text-sm text-muted">Pick one or more places. You can also leave room for ideas.</p>{options(destinationOptions, data.destinations, (v) => toggle("destinations", v))}</>}
        {step === 2 && <><h2 className="mb-1 text-xl font-extrabold">What safari style suits you?</h2><p className="mb-5 text-sm text-muted">Select any experiences or comfort levels you prefer.</p>{options(styleOptions, data.styles, (v) => toggle("styles", v))}</>}
        {step === 3 && <><h2 className="mb-1 text-xl font-extrabold">When would you like to travel?</h2><p className="mb-5 text-sm text-muted">Exact dates or a flexible month both work.</p><div className="mb-4 flex gap-2"><button type="button" onClick={() => update("dateMode", "flexible")} className={`rounded-full px-4 py-2 text-sm font-bold ${data.dateMode === "flexible" ? "bg-brand text-white" : "bg-[#f1f5f2]"}`}>Flexible dates</button><button type="button" onClick={() => update("dateMode", "exact")} className={`rounded-full px-4 py-2 text-sm font-bold ${data.dateMode === "exact" ? "bg-brand text-white" : "bg-[#f1f5f2]"}`}>I know my dates</button></div>{data.dateMode === "exact" ? <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Arrival date<input type="date" value={data.startDate} onChange={(e) => update("startDate", e.target.value)} className={`${field} mt-1`} /></label><label className="text-sm font-bold">Departure date<input type="date" value={data.endDate} onChange={(e) => update("endDate", e.target.value)} className={`${field} mt-1`} /></label></div> : <><p className="mb-3 text-sm font-bold">Preferred months</p>{options(["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec", "Any time"], data.months, (v) => toggle("months", v))}<label className="mt-5 block text-sm font-bold">How long would you like to travel?<select value={data.duration} onChange={(e) => update("duration", e.target.value)} className={`${field} mt-1`}><option value="">Choose a trip length</option>{durations.map((d) => <option key={d}>{d}</option>)}</select></label></>}</>}
        {step === 4 && <><h2 className="mb-1 text-xl font-extrabold">Who is travelling and what is your budget?</h2><p className="mb-5 text-sm text-muted">A rough estimate helps us suggest realistic options.</p><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">Group type<select value={data.party} onChange={(e) => update("party", e.target.value)} className={`${field} mt-1`}>{["Myself", "Couple", "Family", "Friends", "Group", "Other"].map((x) => <option key={x}>{x}</option>)}</select></label><label className="text-sm font-bold">Adults<input type="number" min={1} max={100} value={data.adults} onChange={(e) => update("adults", Number(e.target.value))} className={`${field} mt-1`} /></label><label className="text-sm font-bold">Children<input type="number" min={0} max={100} value={data.children} onChange={(e) => update("children", Number(e.target.value))} className={`${field} mt-1`} /></label><label className="text-sm font-bold">Budget per person<select value={data.budget} onChange={(e) => update("budget", e.target.value)} className={`${field} mt-1`}><option value="">Choose a budget</option>{budgets.map((x) => <option key={x}>{x}</option>)}</select></label></div></>}
        {step === 5 && <><h2 className="mb-1 text-xl font-extrabold">Where can we send your ideas?</h2><p className="mb-5 text-sm text-muted">Our team will use these details to reply about your safari.</p><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold">First and last name<input required minLength={2} name="name" autoComplete="name" value={data.name} onChange={(e) => update("name", e.target.value)} className={`${field} mt-1`} /></label><label className="text-sm font-bold">Email address<input required type="email" name="email" autoComplete="email" value={data.email} onChange={(e) => update("email", e.target.value)} className={`${field} mt-1`} /></label><label className="text-sm font-bold">Country of residence<input name="country" autoComplete="country-name" value={data.country} onChange={(e) => update("country", e.target.value)} placeholder="e.g. Kenya" className={`${field} mt-1`} /></label><label className="text-sm font-bold">Phone / WhatsApp <span className="font-normal text-muted">(optional)</span><input type="tel" name="phone" autoComplete="tel" value={data.phone} onChange={(e) => update("phone", e.target.value)} className={`${field} mt-1`} /></label><label className="text-sm font-bold sm:col-span-2">Anything else we should know? <span className="font-normal text-muted">(optional)</span><textarea rows={3} value={data.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Special interests, accessibility needs, or anything you want us to consider" className={`${field} mt-1 h-auto py-3`} /></label></div><input type="hidden" name="message" value={message} /><input type="hidden" name="topic" value="general" /><input type="hidden" name="subject" value="Custom safari plan request" /><input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />{error?.error && <p role="alert" className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-[#b83300]">{error.error}</p>}<p className="mt-4 text-xs text-muted">This is a free enquiry. Tour companies will confirm availability and payment terms with you directly.</p></>}
      </div>
      <div className="mt-6 flex items-center justify-between border-t border-line pt-5"><button type="button" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0 || pending} className="inline-flex h-11 items-center gap-1 rounded-xl px-3 text-sm font-bold text-muted hover:bg-[#f4f7f4] disabled:invisible"><ChevronLeft className="size-4"/> Back</button><button type="submit" disabled={!canContinue || pending} className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-extrabold text-white transition hover:bg-[#0b7b6c] disabled:opacity-50">{pending ? <><Loader2 className="size-4 animate-spin"/> Sending…</> : step === steps.length - 1 ? "Send safari request" : <>Continue <ChevronRight className="size-4"/></>}</button></div>
    </form>
  </div>;
}
