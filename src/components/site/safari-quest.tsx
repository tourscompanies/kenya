"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { sendSafariPlan, type ContactState } from "@/app/actions/contact";
import { ChevronLeft, ChevronRight, Loader2, Minus, Plus } from "@/lib/icons";

/**
 * "Kenya Safari Quest": the safari planner as a short game. One question per screen, a passport that
 * collects a Big Five stamp per step, a progress bar that starts a little filled (people finish more often),
 * a live "safari match" with a sample route, and a celebration at the end. The request is sent exactly
 * like the old planner (contact message to the team).
 */

type Opt = { v: string; e: string; d: string };
const TRIPS: Opt[] = [
  { v: "Wildlife safari", e: "🦁", d: "Big cats, elephants and the Big Five" },
  { v: "Safari and beach", e: "🐬", d: "Game drives, then the Indian Ocean" },
  { v: "Family holiday", e: "🐘", d: "Easy days and child-friendly lodges" },
  { v: "Honeymoon", e: "🦩", d: "Romantic camps and long sunsets" },
  { v: "Culture and people", e: "🛖", d: "Maasai villages and local life" },
  { v: "Adventure", e: "🧗", d: "Hikes, cycling and Mount Kenya" },
  { v: "Solo trip", e: "🎒", d: "Join a group and meet travellers" },
  { v: "Help me choose", e: "🧭", d: "Not sure yet? We’ll suggest ideas" },
];
type Place = Opt & { best: string; slug?: string };
const PLACES: Place[] = [
  { v: "Maasai Mara", e: "🦁", d: "Big cats and the Great Migration", best: "Jul–Oct", slug: "maasai-mara" },
  { v: "Amboseli", e: "🐘", d: "Elephant herds below Kilimanjaro", best: "Jun–Oct", slug: "amboseli" },
  { v: "Tsavo", e: "🐃", d: "Red-dust elephants, lions and buffalo", best: "Jun–Oct", slug: "tsavo" },
  { v: "Samburu", e: "🦒", d: "Reticulated giraffe and Grevy’s zebra", best: "Jun–Oct", slug: "samburu" },
  { v: "Laikipia", e: "🦏", d: "Rhinos in Ol Pejeta and the conservancies", best: "Jun–Oct", slug: "ol-pejeta" },
  { v: "Lake Nakuru", e: "🦩", d: "Flamingos, pelicans and rhinos", best: "All year", slug: "lake-nakuru" },
  { v: "Lake Naivasha", e: "🦛", d: "Hippos, boat rides and Hell’s Gate cycling", best: "All year", slug: "naivasha" },
  { v: "Kenya coast", e: "🏝️", d: "Diani, Watamu and Lamu beaches", best: "Dec–Mar", slug: "diani" },
  { v: "Nairobi", e: "🏙️", d: "Giraffe Centre, baby elephants and a city park", best: "All year", slug: "nairobi" },
  { v: "Mount Kenya", e: "🏔️", d: "Africa’s second-highest mountain", best: "Jan–Feb, Aug–Sep", slug: "mount-kenya" },
  { v: "Tanzania, Uganda or Rwanda", e: "🌍", d: "Add another country to the trip", best: "Ask us" },
  { v: "Open to ideas", e: "🧭", d: "Suggest the best places for me", best: "Any time" },
];
const COMFORT = [
  { v: "Camping safari", e: "⛺", d: "Tents under the stars, the best value" },
  { v: "Mid-range lodge", e: "🏡", d: "Comfortable rooms and good food" },
  { v: "Luxury lodge", e: "🛎️", d: "Top camps, views and service" },
  { v: "Fly-in luxury", e: "✈️", d: "Light aircraft between parks" },
];
const EXTRAS: Opt[] = [
  { v: "Hot-air balloon", e: "🎈", d: "" }, { v: "Walking safari", e: "🥾", d: "" }, { v: "Beach days", e: "🏖️", d: "" },
  { v: "Cultural visit", e: "🪘", d: "" }, { v: "Photography focus", e: "📷", d: "" }, { v: "Night game drive", e: "🌙", d: "" },
];
const MONTHS = [
  { m: "Jan", tag: "dry", note: "Dry, warm and calving season" }, { m: "Feb", tag: "dry", note: "Dry and great for game viewing" },
  { m: "Mar", tag: "green", note: "Rains start, fewer visitors" }, { m: "Apr", tag: "green", note: "Green season, lower prices" },
  { m: "May", tag: "green", note: "Green season, lower prices" }, { m: "Jun", tag: "dry", note: "Dry season begins" },
  { m: "Jul", tag: "migration", note: "Great Migration in the Mara" }, { m: "Aug", tag: "migration", note: "River crossings, peak season" },
  { m: "Sep", tag: "migration", note: "Migration still in the Mara" }, { m: "Oct", tag: "migration", note: "Migration, quieter than August" },
  { m: "Nov", tag: "green", note: "Short rains, lush and green" }, { m: "Dec", tag: "dry", note: "Festive season, book early" },
] as const;
const BUDGETS = ["Under $1,000 per person", "$1,000–$2,500 per person", "$2,500–$5,000 per person", "$5,000–$10,000 per person", "$10,000+ per person", "Flexible / need advice"];
const STEPS = [
  { title: "Your trip", stamp: "🦁", animal: "Lion", fact: "Lions rest for up to 20 hours a day, so dawn and dusk game drives give the best sightings." },
  { title: "Where to go", stamp: "🐘", animal: "Elephant", fact: "Amboseli’s elephants are among the most studied in the world, with family records going back decades." },
  { title: "Safari style", stamp: "🐃", animal: "Buffalo", fact: "Cape buffalo live in herds of hundreds and look out for one another, even against lions." },
  { title: "When", stamp: "🐆", animal: "Leopard", fact: "Leopards often haul their prey up into trees. Look up at the acacias in the Mara!" },
  { title: "Who is going", stamp: "🦏", animal: "Rhino", fact: "Kenya protects both black and white rhinos, with good chances of seeing them at Lake Nakuru and Ol Pejeta." },
  { title: "Your details", stamp: "🎉", animal: "Passport", fact: "Last step! Tell us where to send your ideas and your Big Five passport is complete." },
];
const field = "h-12 w-full rounded-2xl border border-[#e6e1d8] bg-white px-4 text-[15px] outline-none transition focus:border-[#0d9482] focus:ring-4 focus:ring-[#0d9482]/15";

type State = {
  journey: string[]; destinations: string[]; comfort: number; group: "Private" | "Small group" | "Either"; extras: string[];
  months: string[]; nights: number; adults: number; children: number; budget: string;
  name: string; email: string; phone: string; country: string; notes: string;
};
const initial: State = { journey: [], destinations: [], comfort: 1, group: "Either", extras: [], months: [], nights: 6, adults: 2, children: 0, budget: "", name: "", email: "", phone: "", country: "", notes: "" };

/** Who the traveller is, from their answers: a fun title, used in the summary and the team's message. */
function matchFor(d: State) {
  const has = (k: string) => d.journey.includes(k) || d.destinations.includes(k);
  if (has("Honeymoon")) return { e: "🦩", title: "Flamingo Romantic", text: "Private game drives, sunset sundowners and a few lazy days by the ocean." };
  if (has("Safari and beach") || has("Kenya coast")) return { e: "🐬", title: "Bush and Beach Explorer", text: "Big game first, then barefoot days on the Indian Ocean." };
  if (has("Family holiday")) return { e: "🐘", title: "Gentle Giant Family", text: "Short drives, family rooms and plenty of elephants and giraffes." };
  if (has("Adventure") || has("Mount Kenya") || has("Laikipia")) return { e: "🦏", title: "Rhino Trailblazer", text: "Walking safaris, cycling with zebras and wild conservancies." };
  if (has("Culture and people")) return { e: "🛖", title: "Culture Seeker", text: "Maasai villages, local guides and stories behind the landscapes." };
  if (has("Wildlife safari") || has("Maasai Mara")) return { e: "🦁", title: "Big Cat Chaser", text: "Early starts in the Mara with the best chances of lions, cheetahs and leopards." };
  return { e: "🧭", title: "Curious Explorer", text: "Tell us a little more and we’ll shape a safari around you." };
}

/** A simple sample route: the chosen Kenyan places with the nights shared between them. */
function routeFor(d: State) {
  const picks = PLACES.filter((p) => p.slug && d.destinations.includes(p.v)).slice(0, 4);
  if (!picks.length) return [];
  const base = Math.floor(d.nights / picks.length);
  let extra = d.nights - base * picks.length;
  return picks.map((p) => ({ ...p, nights: Math.max(1, base + (extra-- > 0 ? 1 : 0)) }));
}

export function SafariQuest({ preferred }: { preferred?: { name: string; slug: string } }) {
  const [d, setD] = useState<State>(initial);
  const [step, setStep] = useState(0);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<ContactState>();
  const [pending, start] = useTransition();
  const [startedAt] = useState(() => Date.now());
  const set = <K extends keyof State>(k: K, v: State[K]) => setD((s) => ({ ...s, [k]: v }));
  const toggle = (k: "journey" | "destinations" | "extras" | "months", v: string) => setD((s) => ({ ...s, [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] }));

  const ok = [d.journey.length > 0, d.destinations.length > 0, true, d.months.length > 0 && d.nights > 0, !!d.budget && d.adults > 0, d.name.trim().length > 1 && /\S+@\S+\.\S+/.test(d.email)];
  const earned = ok.slice(0, step).filter(Boolean).length;
  const progress = Math.round(10 + (step / STEPS.length) * 90); // starts at 10%, so the first step already feels underway
  const match = useMemo(() => matchFor(d), [d]);
  const route = useMemo(() => routeFor(d), [d]);

  const message = [
    "Custom safari plan request (Safari Quest)",
    preferred ? `Preferred business: ${preferred.name} (profile: /companies/${preferred.slug})` : "",
    `Traveller type: ${match.title}`,
    `Trip interests: ${d.journey.join(", ") || "Not selected"}`,
    `Destinations: ${d.destinations.join(", ") || "Not selected"}`,
    route.length ? `Sample route: ${route.map((r) => `${r.v} ${r.nights}n`).join(" → ")}` : "",
    `Comfort: ${COMFORT[d.comfort].v}; ${d.group === "Either" ? "private or small group" : d.group}`,
    d.extras.length ? `Wish list: ${d.extras.join(", ")}` : "",
    `When: ${d.months.join(", ") || "Flexible"}; about ${d.nights} nights`,
    `Group: ${d.adults} adult(s), ${d.children} child(ren)`,
    `Budget: ${d.budget || "Not selected"}`,
    `Country of residence: ${d.country || "Not provided"}`,
    d.notes ? `Extra details: ${d.notes}` : "",
  ].filter(Boolean).join("\n");

  function next(form: HTMLFormElement) {
    if (step < STEPS.length - 1) { setStep(step + 1); window.scrollTo({ top: (document.getElementById("quest")?.offsetTop ?? 0) - 80, behavior: "smooth" }); return; }
    const fd = new FormData(form);
    fd.set("message", message); fd.set("subject", "Custom safari plan request"); fd.set("topic", "general"); fd.set("startedAt", String(startedAt));
    start(async () => {
      const r = await sendSafariPlan(fd);
      if (r?.ok) setSent(true); else setError(r);
    });
  }

  if (sent) return <Celebration match={match} route={route} name={d.name.split(" ")[0]} />;

  return (
    <div id="quest" className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <form onSubmit={(e) => { e.preventDefault(); if (ok[step]) next(e.currentTarget); }} className="min-w-0 overflow-hidden rounded-[28px] bg-white shadow-[0_30px_70px_-40px_#3b2a1a66] ring-1 ring-[#efebe4]">
        {/* Progress trail with Big Five stamps */}
        <div className="border-b border-[#f0ece5] bg-[linear-gradient(180deg,#fffaf5,#fff)] px-5 pb-4 pt-5 sm:px-8">
          {preferred && <p className="mb-3 rounded-2xl bg-[#e3f4f1] px-4 py-2.5 text-sm text-[#0b6e61]"><strong>Planning with {preferred.name}</strong>: we’ll pass your answers on.</p>}
          <div className="flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-[0.14em] text-[#8a8f8a]">
            <span>Step {step + 1} of {STEPS.length} · {STEPS[step].title}</span>
            <span className="rounded-full bg-[#fdeee6] px-2.5 py-1 text-[#c23700]">{earned * 20} XP</span>
          </div>
          <div className="relative mt-3 h-3 rounded-full bg-[#f1ede6]">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#EF4300,#e8894f,#0D9482)] transition-[width] duration-700 ease-out" style={{ width: `${progress}%` }} />
            <span className="absolute -top-3 text-2xl transition-[left] duration-700 ease-out motion-safe:animate-[quest-bob_1.6s_ease-in-out_infinite]" style={{ left: `calc(${progress}% - 14px)` }} aria-hidden>🚙</span>
          </div>
          <ol className="mt-4 flex justify-between gap-1" aria-label="Safari passport stamps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col items-center gap-1">
                <button type="button" disabled={i > step} onClick={() => setStep(i)} aria-label={`${s.title}${i < step ? " (done)" : ""}`}
                  className={`grid size-10 place-items-center rounded-full text-xl transition sm:size-11 ${i < step ? "bg-[#0D9482] shadow-[0_6px_14px_-6px_#0d9482]" : i === step ? "bg-[#fdeee6] ring-2 ring-[#EF4300] motion-safe:animate-[quest-pop_.4s_ease-out]" : "bg-[#f4f1ec] grayscale opacity-50"}`}>
                  <span aria-hidden>{s.stamp}</span>
                </button>
                <span className={`hidden text-[10px] font-bold sm:block ${i <= step ? "text-[#3c4440]" : "text-[#b5b8b3]"}`}>{s.animal}</span>
              </li>
            ))}
          </ol>
        </div>

        <div key={step} className="min-h-[420px] px-5 py-6 motion-safe:animate-[quest-in_.35s_ease-out] sm:px-8 sm:py-8">
          {step === 0 && (
            <Q title="What kind of safari are you dreaming of?" sub="Pick everything that sounds like you.">
              <Cards opts={TRIPS} sel={d.journey} onPick={(v) => toggle("journey", v)} />
            </Q>
          )}
          {step === 1 && (
            <Q title="Where should your safari go?" sub="Choose the places you’d love to see. Each one shows its best months.">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {PLACES.map((p) => {
                  const on = d.destinations.includes(p.v);
                  return (
                    <button type="button" key={p.v} aria-pressed={on} onClick={() => toggle("destinations", p.v)}
                      className={`group flex items-center gap-3 rounded-2xl p-3 text-left ring-1 transition active:scale-[.98] ${on ? "bg-[#eef8f6] ring-2 ring-[#0D9482]" : "bg-[#faf8f5] ring-[#efebe4] hover:ring-[#0d9482]/40"}`}>
                      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl transition ${on ? "bg-white motion-safe:animate-[quest-pop_.35s_ease-out]" : "bg-white"}`} aria-hidden>{p.e}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-[#1d2420]">{p.v}</span>
                        <span className="block text-xs leading-snug text-[#737a75]">{p.d}</span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${on ? "bg-[#0D9482] text-white" : "bg-white text-[#6b706b] ring-1 ring-[#e9e5dd]"}`}>{p.best}</span>
                    </button>
                  );
                })}
              </div>
            </Q>
          )}
          {step === 2 && (
            <Q title="How do you like to travel?" sub="Slide to your comfort level, then add anything on your wish list.">
              <div className="rounded-3xl bg-[#faf8f5] p-5 ring-1 ring-[#efebe4]">
                <div className="flex items-center gap-4">
                  <span className="grid size-16 shrink-0 place-items-center rounded-3xl bg-white text-4xl shadow-sm motion-safe:animate-[quest-pop_.35s_ease-out]" key={d.comfort} aria-hidden>{COMFORT[d.comfort].e}</span>
                  <div><p className="text-lg font-bold">{COMFORT[d.comfort].v}</p><p className="text-sm text-[#737a75]">{COMFORT[d.comfort].d}</p></div>
                </div>
                <input type="range" min={0} max={3} step={1} value={d.comfort} onChange={(e) => set("comfort", Number(e.target.value))} aria-label="Comfort level" className="mt-5 w-full accent-[#EF4300]" />
                <div className="mt-1 flex justify-between text-[11px] font-semibold text-[#8a8f8a]"><span>Budget</span><span>Luxury</span></div>
              </div>
              <p className="mb-2 mt-5 text-sm font-bold">Private or with others?</p>
              <div className="flex flex-wrap gap-2">
                {(["Private", "Small group", "Either"] as const).map((g) => <button type="button" key={g} aria-pressed={d.group === g} onClick={() => set("group", g)} className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${d.group === g ? "bg-[#0D9482] text-white ring-[#0D9482]" : "bg-white ring-[#e6e1d8]"}`}>{g === "Private" ? "🚙 Private vehicle" : g === "Small group" ? "👥 Small group" : "🤷 Either is fine"}</button>)}
              </div>
              <p className="mb-2 mt-5 text-sm font-bold">Wish list <span className="font-normal text-[#8a8f8a]">(optional)</span></p>
              <div className="flex flex-wrap gap-2">
                {EXTRAS.map((x) => { const on = d.extras.includes(x.v); return <button type="button" key={x.v} aria-pressed={on} onClick={() => toggle("extras", x.v)} className={`rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition active:scale-95 ${on ? "bg-[#fdeee6] text-[#c23700] ring-[#EF4300]" : "bg-white ring-[#e6e1d8]"}`}>{x.e} {x.v}</button>; })}
              </div>
            </Q>
          )}
          {step === 3 && (
            <Q title="When would you like to go?" sub="Tap the months that work. 🦓 marks the Great Migration, 🌿 the green season with lower prices.">
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {MONTHS.map((m) => {
                  const on = d.months.includes(m.m);
                  return (
                    <button type="button" key={m.m} aria-pressed={on} onClick={() => toggle("months", m.m)} title={m.note}
                      className={`relative rounded-2xl p-3 text-left ring-1 transition active:scale-95 ${on ? "bg-[#eef8f6] ring-2 ring-[#0D9482]" : "bg-[#faf8f5] ring-[#efebe4]"}`}>
                      <span className="block text-base font-bold">{m.m}</span>
                      <span className="block text-[10px] leading-tight text-[#737a75]">{m.note}</span>
                      <span className="absolute right-2 top-2 text-sm" aria-hidden>{m.tag === "migration" ? "🦓" : m.tag === "green" ? "🌿" : "☀️"}</span>
                    </button>
                  );
                })}
              </div>
              <button type="button" onClick={() => set("months", d.months.length === 12 ? [] : MONTHS.map((m) => m.m))} className="mt-3 text-sm font-semibold text-[#0b6e61] underline">{d.months.length === 12 ? "Clear months" : "I’m flexible: any month"}</button>
              <div className="mt-6 rounded-3xl bg-[#faf8f5] p-5 ring-1 ring-[#efebe4]">
                <div className="flex items-end justify-between"><p className="text-sm font-bold">How many nights?</p><p className="text-2xl font-bold text-[#EF4300]">{d.nights}<span className="text-sm text-[#737a75]"> nights</span></p></div>
                <input type="range" min={2} max={21} value={d.nights} onChange={(e) => set("nights", Number(e.target.value))} aria-label="Number of nights" className="mt-3 w-full accent-[#0D9482]" />
                <p className="mt-1 text-xs text-[#737a75]">{d.nights <= 3 ? "A quick escape: one park works best." : d.nights <= 7 ? "The classic: two or three parks." : d.nights <= 12 ? "Time for safari plus the coast." : "The grand tour: Kenya and maybe a neighbour too."}</p>
              </div>
            </Q>
          )}
          {step === 4 && (
            <Q title="Who’s coming along?" sub="Group size and a rough budget help us find realistic options.">
              <div className="grid gap-3 sm:grid-cols-2">
                <Counter label="Adults" icon="🧑" value={d.adults} min={1} onChange={(n) => set("adults", n)} />
                <Counter label="Children" icon="🧒" value={d.children} min={0} onChange={(n) => set("children", n)} />
              </div>
              <p className="mt-2 text-2xl tracking-widest" aria-hidden>{"🧑".repeat(Math.min(d.adults, 10))}{"🧒".repeat(Math.min(d.children, 10))}</p>
              <p className="mb-2 mt-5 text-sm font-bold">Budget per person</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {BUDGETS.map((b, i) => <button type="button" key={b} aria-pressed={d.budget === b} onClick={() => set("budget", b)} className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold ring-1 transition active:scale-[.98] ${d.budget === b ? "bg-[#eef8f6] ring-2 ring-[#0D9482]" : "bg-[#faf8f5] ring-[#efebe4]"}`}><span aria-hidden className="text-lg">{i < 5 ? "💵".repeat(Math.min(i + 1, 4)) : "🤝"}</span>{b}</button>)}
              </div>
            </Q>
          )}
          {step === 5 && (
            <Q title="Where should we send your safari ideas?" sub="Our team replies with suggestions and suitable Kenyan tour companies. It’s free.">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-bold">Your name<input required minLength={2} name="name" autoComplete="name" value={d.name} onChange={(e) => set("name", e.target.value)} className={`${field} mt-1`} /></label>
                <label className="text-sm font-bold">Email<input required type="email" name="email" autoComplete="email" value={d.email} onChange={(e) => set("email", e.target.value)} className={`${field} mt-1`} /></label>
                <label className="text-sm font-bold">Country you live in<input name="country" autoComplete="country-name" value={d.country} onChange={(e) => set("country", e.target.value)} placeholder="e.g. United Kingdom" className={`${field} mt-1`} /></label>
                <label className="text-sm font-bold">WhatsApp or phone <span className="font-normal text-[#8a8f8a]">(optional)</span><input type="tel" name="phone" autoComplete="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} className={`${field} mt-1`} /></label>
                <label className="text-sm font-bold sm:col-span-2">Anything else? <span className="font-normal text-[#8a8f8a]">(optional)</span><textarea rows={3} value={d.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Celebrations, dietary needs, accessibility, must-see animals…" className={`${field} mt-1 h-auto py-3`} /></label>
              </div>
              <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
              {error?.error && <p role="alert" className="mt-4 rounded-2xl bg-[#fdeee6] px-4 py-3 text-sm font-semibold text-[#b83300]">{error.error}</p>}
            </Q>
          )}
          {/* Fun fact for each stamp */}
          <p className="mt-6 flex gap-3 rounded-2xl bg-[#fff8ef] p-4 text-sm text-[#5a4a3a] ring-1 ring-[#f6e3cf]"><span className="text-xl" aria-hidden>{STEPS[step].stamp}</span><span><strong>Safari fact:</strong> {STEPS[step].fact}</span></p>
        </div>

        <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-[#f0ece5] bg-white/95 px-5 py-4 backdrop-blur sm:px-8">
          <button type="button" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0 || pending} className="inline-flex h-12 items-center gap-1 rounded-2xl px-3 text-sm font-bold text-[#737a75] hover:bg-[#f6f3ee] disabled:invisible"><ChevronLeft className="size-4" /> Back</button>
          <button type="submit" disabled={!ok[step] || pending} className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#EF4300] px-6 text-[15px] font-bold text-white shadow-[0_12px_24px_-12px_#ef4300] transition hover:bg-[#d23b00] active:scale-[.98] disabled:opacity-40 disabled:shadow-none">
            {pending ? <><Loader2 className="size-4 animate-spin" /> Sending…</> : step === STEPS.length - 1 ? <>Complete my passport 🎉</> : <>Earn the {STEPS[step].animal.toLowerCase()} stamp <ChevronRight className="size-4" /></>}
          </button>
        </div>
      </form>

      {/* Live match: who they are and a sample route, updating as they answer */}
      <aside className="rounded-[28px] bg-[linear-gradient(160deg,#EF4300_0%,#d9814a_35%,#5aa58a_70%,#0D9482_100%)] p-[2px] shadow-[0_30px_60px_-40px_#0d9482] lg:sticky lg:top-[calc(var(--site-header-height)+20px)]">
        <div className="rounded-[26px] bg-white/95 p-5 backdrop-blur">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8a8f8a]">Your safari match</p>
          <div className="mt-3 flex items-center gap-3">
            <span key={match.title} className="grid size-14 place-items-center rounded-2xl bg-[#fdeee6] text-3xl motion-safe:animate-[quest-pop_.4s_ease-out]" aria-hidden>{match.e}</span>
            <div><p className="text-lg font-bold leading-tight">{match.title}</p><p className="text-xs text-[#737a75]">{d.adults + d.children} traveller{d.adults + d.children === 1 ? "" : "s"} · {d.nights} nights · {COMFORT[d.comfort].v.toLowerCase()}</p></div>
          </div>
          <p className="mt-3 text-sm text-[#56645b]">{match.text}</p>
          {route.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#8a8f8a]">Sample route</p>
              <ol className="mt-2 space-y-1.5">
                {route.map((r, i) => (
                  <li key={r.v} className="flex items-center gap-2.5 text-sm">
                    <span className="grid size-7 place-items-center rounded-full bg-[#0D9482] text-xs font-bold text-white">{i + 1}</span>
                    <span aria-hidden>{r.e}</span><span className="flex-1 font-semibold">{r.v}</span><span className="text-xs text-[#737a75]">{r.nights} night{r.nights === 1 ? "" : "s"}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-[11px] text-[#8a8f8a]">A starting idea. Your tour company fine-tunes the route.</p>
            </div>
          )}
          <div className="mt-4 rounded-2xl bg-[#faf8f5] p-3">
            <p className="text-xs font-bold text-[#3c4440]">Big Five passport · {earned}/5</p>
            <p className="mt-1 text-2xl tracking-wide" aria-label={`${earned} of 5 stamps collected`}>{STEPS.slice(0, 5).map((s, i) => <span key={s.animal} className={i < earned ? "" : "opacity-20 grayscale"}>{s.stamp}</span>)}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Q({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return <><h2 className="text-[clamp(22px,2.6vw,28px)] font-bold leading-tight tracking-tight text-[#1d2420]">{title}</h2><p className="mb-5 mt-1 text-sm text-[#737a75]">{sub}</p>{children}</>;
}

function Cards({ opts, sel, onPick }: { opts: Opt[]; sel: string[]; onPick: (v: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {opts.map((o) => {
        const on = sel.includes(o.v);
        return (
          <button type="button" key={o.v} aria-pressed={on} onClick={() => onPick(o.v)}
            className={`group flex flex-col items-center gap-1.5 rounded-3xl p-4 text-center ring-1 transition active:scale-95 ${on ? "bg-[#eef8f6] ring-2 ring-[#0D9482] shadow-[0_12px_24px_-16px_#0d9482]" : "bg-[#faf8f5] ring-[#efebe4] hover:-translate-y-0.5 hover:ring-[#0d9482]/40"}`}>
            <span className={`text-4xl transition ${on ? "motion-safe:animate-[quest-pop_.35s_ease-out]" : "group-hover:scale-110"}`} aria-hidden>{o.e}</span>
            <span className="text-sm font-bold text-[#1d2420]">{o.v}</span>
            <span className="text-[11px] leading-snug text-[#737a75]">{o.d}</span>
          </button>
        );
      })}
    </div>
  );
}

function Counter({ label, icon, value, min, onChange }: { label: string; icon: string; value: number; min: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-[#faf8f5] p-4 ring-1 ring-[#efebe4]">
      <span className="flex items-center gap-2 font-bold"><span className="text-2xl" aria-hidden>{icon}</span>{label}</span>
      <span className="flex items-center gap-3">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`} className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-[#e6e1d8] disabled:opacity-30"><Minus className="size-4" /></button>
        <span className="w-6 text-center text-lg font-bold" aria-live="polite">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(30, value + 1))} aria-label={`More ${label.toLowerCase()}`} className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-[#e6e1d8]"><Plus className="size-4" /></button>
      </span>
    </div>
  );
}

function Celebration({ match, route, name }: { match: { e: string; title: string; text: string }; route: (Place & { nights: number })[]; name: string }) {
  const confetti = ["🦁", "🐘", "🐃", "🐆", "🦏", "🦒", "🦓", "🎉", "✨"];
  const first = route[0];
  return (
    <div className="relative mx-auto max-w-2xl overflow-hidden rounded-[32px] bg-white p-8 text-center shadow-[0_30px_70px_-40px_#3b2a1a66] ring-1 ring-[#efebe4] sm:p-12" role="status">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
        {Array.from({ length: 22 }).map((_, i) => (
          <span key={i} className="absolute top-[-10%] text-2xl animate-[quest-fall_3.2s_ease-in_forwards]" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.18}s` }}>{confetti[i % confetti.length]}</span>
        ))}
      </div>
      <p className="text-6xl" aria-hidden>{match.e}</p>
      <p className="mt-3 text-xs font-bold uppercase tracking-[0.18em] text-[#EF4300]">Big Five passport complete</p>
      <h2 className="mt-2 text-[clamp(24px,3vw,32px)] font-bold leading-tight">Asante{name ? `, ${name}` : ""}! You’re a {match.title}.</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[#737a75]">Your safari ideas are with our team. We’ve emailed you a copy and will reply with suggestions and suitable tour companies. Nothing has been charged.</p>
      <p className="mt-5 text-3xl tracking-widest" aria-hidden>🦁🐘🐃🐆🦏</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {first?.slug && <Link href={`/packages?loc=${first.slug}`} className="inline-flex h-12 items-center rounded-2xl bg-[#0D9482] px-5 text-sm font-bold text-white hover:bg-[#0b7b6c]">See {first.v} tours now</Link>}
        <Link href="/top-100-companies" className="inline-flex h-12 items-center rounded-2xl bg-[#fdeee6] px-5 text-sm font-bold text-[#c23700] hover:bg-[#fbdccb]">Meet the Top 100 companies</Link>
        <a href={`https://wa.me/?text=${encodeURIComponent(`I just planned my Kenya safari: I’m a ${match.title} ${match.e}! Plan yours: https://www.tourcompaniesinkenya.co.ke/plan-safari`)}`} target="_blank" rel="noopener" className="inline-flex h-12 items-center rounded-2xl px-5 text-sm font-bold text-[#0b6e61] ring-1 ring-[#cdeae4] hover:bg-[#eef8f6]">Share on WhatsApp</a>
      </div>
    </div>
  );
}
