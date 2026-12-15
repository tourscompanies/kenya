import "./itinerary.css";
import type { CSSProperties, ReactNode } from "react";
import type { ItineraryView, LayoutId } from "@/lib/itinerary-html/data";
import { LAYOUTS } from "@/lib/itinerary-html/data";

/*
 * The nine itinerary layouts, rendered from a package's own content.
 * Plain React with no server-only code, so the same markup powers the traveller's page and
 * the company's live preview. Colours: --brand (primary) and --accent (secondary).
 */

const FALLBACK = ["/itinerary/camp.svg", "/itinerary/wildlife.svg", "/itinerary/savanna.svg"];
const cssUrl = (u: string) => `url("${u.replace(/["\\\n]/g, "")}")`;

function Ico({ d }: { d: string }) {
  return <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
}
const ICONS = {
  cal: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 10h18",
  pin: "M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Zm-8-2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  mtn: "m2 21 10-17 10 17H2Zm5 0 5-8 5 8",
  tag: "M3 7h18v12H3zM3 11h18m-5 4h2",
  users: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1m7-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 9v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
};

type Ctx = { v: ItineraryView; pic: (i: number) => string; layout: (typeof LAYOUTS)[number] };

function Mast({ v, layout }: Ctx) {
  return (
    <header className="mast">
      <div className="brand">
        {/* eslint-disable-next-line @next/next/no-img-element -- printed document: a plain img keeps the logo in the PDF */}
        <span className="mark" aria-hidden="true">{v.company.logo ? <img src={v.company.logo} alt="" /> : v.company.name.slice(0, 1).toUpperCase()}</span>
        {v.company.name}
      </div>
      <div className="edition">{v.destination ? `${v.destination} · ` : ""}Travel itinerary<br />{layout.name}</div>
    </header>
  );
}

function Price({ v, className }: { v: ItineraryView; className?: string }) {
  return (
    <div className={`price ${className ?? ""}`}>
      <span>{v.price ? "Guide price · per adult, from" : "Price"}</span>
      <strong>{v.price ?? "On request"}</strong>
      <span>To be confirmed by the operator</span>
    </div>
  );
}

function Facts({ v }: { v: ItineraryView }) {
  const items: [string, string, string][] = [[ICONS.cal, "Duration", v.duration]];
  if (v.destination) items.push([ICONS.pin, "Destination", v.destination]);
  if (v.style) items.push([ICONS.mtn, "Trip type", v.style]);
  else if (v.groupMax) items.push([ICONS.users, "Group size", `Up to ${v.groupMax}`]);
  items.push([ICONS.tag, "Per adult, from", v.price ?? "On request"]);
  return (
    <div className="facts" style={{ "--facts": items.length } as CSSProperties}>
      {items.map(([d, k, val]) => <div key={k} className="fact"><Ico d={d} /><small>{k}</small><b>{val}</b></div>)}
    </div>
  );
}

function Head({ eyebrow, title, aside }: { eyebrow: string; title: string; aside?: ReactNode }) {
  return <div className="section-head"><div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2></div>{aside}</div>;
}

const WORDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const daysWord = (n: number) => (n >= 1 && n <= 10 ? WORDS[n - 1] : String(n));
const routeLabel = (v: ItineraryView) => v.plan.length > 1 ? `${v.plan[0].title.split(/ to | – | - /)[0]} → ${v.plan[v.plan.length - 1].title.split(/ to | – | - /).pop()}` : (v.destination ?? "");

function DayGrid({ v, pic, reverse }: Ctx & { reverse?: boolean }) {
  return (
    <div className="daygrid">
      {v.plan.map((d, i) => (
        <article key={i} className="day">
          {!reverse && <div className="pic" role="img" aria-label={`Day ${d.day}`} style={{ backgroundImage: cssUrl(pic(i + 1)) }} />}
          <div className="daybody">
            <div className="daynum">Day {String(d.day).padStart(2, "0")}</div>
            <h3>{d.title}</h3>
            {d.text && <p>{d.text}</p>}
          </div>
          {reverse && <div className="pic" role="img" aria-label={`Day ${d.day}`} style={{ backgroundImage: cssUrl(pic(i + 1)) }} />}
        </article>
      ))}
    </div>
  );
}

function Lists({ v }: { v: ItineraryView }) {
  return (
    <>
      <div className="lists">
        <section className="listbox"><h3>Included</h3><ul>{(v.inclusions.length ? v.inclusions : ["Ask the operator what the price includes"]).map((x, i) => <li key={i}>{x}</li>)}</ul></section>
        {v.exclusions.length > 0 && <section className="listbox no"><h3>Not included</h3><ul>{v.exclusions.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
      </div>
      <aside className="note">
        <b>Good to know</b>
        {v.goodToKnow.map((g, i) => <p key={i}>{g}</p>)}
        <p>Prices, dates and availability are subject to operator confirmation.</p>
      </aside>
    </>
  );
}

function Details(c: Ctx) {
  return <section className="pad"><Head eyebrow="The details" title="What your trip includes" /><Lists v={c.v} /></section>;
}

function Booking({ v }: { v: ItineraryView }) {
  const wa = v.company.whatsapp ? `https://wa.me/${v.company.whatsapp.replace(/\D/g, "")}` : null;
  return (
    <section className="booking">
      <div>
        <div className="eyebrow">Enquiries &amp; reservations</div>
        <h2>{v.destination ? `Make ${v.destination} yours.` : "Make this trip yours."}</h2>
        <p>{v.company.licenceChecked ? "Licence documents checked by Tour Companies in Kenya." : "Ask for a valid TRA licence before you pay."}</p>
      </div>
      <div className="contact-block">
        <b>{v.company.name}</b>
        {wa && <a href={wa}>WhatsApp {v.company.whatsapp}</a>}
        {v.company.phone && v.company.phone !== v.company.whatsapp && <a href={`tel:${v.company.phone}`}>Call {v.company.phone}</a>}
        {v.company.email && <a href={`mailto:${v.company.email}`}>{v.company.email}</a>}
        {v.company.website && <a href={v.company.website}>{v.company.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a>}
        <a className="bookbtn" href={wa ?? v.url}>Request a quote ↗</a>
      </div>
    </section>
  );
}

function Footer({ v, layout }: Ctx) {
  return (
    <footer className="footer">
      <span>{v.preparedFor ? `Prepared for ${v.preparedFor} · ` : ""}{v.date}</span>
      <span>{layout.name} · tourcompaniesinkenya.co.ke{v.sample ? " · Sample offer" : ""}</span>
    </footer>
  );
}

/** A schematic route: numbered stops along a curve, labelled with each day. Not to scale. */
function RouteMap({ v }: { v: ItineraryView }) {
  const stops = v.plan.slice(0, 5);
  const pts = [[250, 120], [190, 95], [135, 140], [100, 190], [175, 215]].slice(0, Math.max(2, stops.length));
  const path = pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
  return (
    <figure>
      <svg className="map" viewBox="0 0 360 265" role="img" aria-label="Schematic route">
        <path fill="color-mix(in oklab, var(--brand) 10%, #f3f0e6)" stroke="color-mix(in oklab, var(--brand) 25%, #d9d4c3)" d="M72 19 133 11 166 30 211 18 273 43 301 84 287 128 320 177 276 224 224 249 175 225 139 187 106 157 74 122 50 63Z" />
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p[0]} cy={p[1]} r="12" fill={i === pts.length - 1 ? "var(--accent)" : "var(--brand)"} />
            <text x={p[0]} y={p[1] + 4} fontSize="12" fontWeight="800" fill="#fff" textAnchor="middle">{i + 1}</text>
          </g>
        ))}
        <text x="180" y="62" fontSize="16" letterSpacing="5" fill="var(--ink)" textAnchor="middle" opacity=".55">KENYA</text>
      </svg>
      <figcaption className="small">Illustrative route · not to scale</figcaption>
    </figure>
  );
}

function Timeline({ v }: { v: ItineraryView }) {
  return (
    <div className="timeline">
      {v.plan.map((d, i) => <div key={i} className="step"><span className="num">{d.day}</span><div><h3>{d.title}</h3>{d.text && <p>{d.text}</p>}</div></div>)}
    </div>
  );
}

function Highlights({ v }: { v: ItineraryView }) {
  return v.highlights.length ? <div className="chips">{v.highlights.map((h) => <span key={h} className="chip">{h}</span>)}</div> : null;
}

function Hero({ v, children, className }: { v: ItineraryView; children?: ReactNode; className?: string }) {
  return (
    <section className={`hero ${className ?? ""}`}>
      <div>
        <div className="eyebrow">{[v.destination ?? "Kenya", v.style].filter(Boolean).join(" · ")}</div>
        <h1>{v.title}</h1>
        {v.summary && <p>{v.summary}</p>}
        {children}
      </div>
    </section>
  );
}

function PosterPhotos({ v, pic }: Ctx) {
  const labels = v.plan.slice(0, 3).map((d) => d.title);
  return (
    <div className="posterphotos">
      {[0, 1, 2].map((i) => <figure key={i}><div className="pic" style={{ backgroundImage: cssUrl(pic(i + 1)) }} /><figcaption>{labels[i] ?? v.destination ?? "Kenya"}</figcaption></figure>)}
    </div>
  );
}

/* ---------- the nine layouts ---------- */
function Safari(c: Ctx) {
  const { v } = c;
  return (
    <>
      <Mast {...c} />
      <Hero v={v}><Price v={v} /></Hero>
      <Facts v={v} />
      <section className="pad">
        <Head eyebrow="01 / The journey" title={`${daysWord(v.days)} ${v.days === 1 ? "day" : "days"} in the wild`} aside={<span className="small">{routeLabel(v)}</span>} />
        {v.overview && <p className="intro">{v.overview}</p>}
        <Highlights v={v} />
        <DayGrid {...c} />
      </section>
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

function Minimal(c: Ctx) {
  const { v } = c;
  const [first, ...rest] = (v.destination ?? v.title).split(/,\s*/);
  return (
    <>
      <Mast {...c} />
      <section className="headline">
        <div>
          <div className="eyebrow">Trip overview · {v.duration}</div>
          <h1>{first}.<br /><span>{rest.length ? rest.join(", ") : "Made simple."}</span></h1>
          <p><b>{v.title}</b>{v.summary ? ` · ${v.summary}` : ""}</p>
        </div>
        <Price v={v} />
      </section>
      <div className="photo" role="img" aria-label={v.title} />
      <Facts v={v} />
      <section className="pad">
        <Head eyebrow="Day by day" title="Your journey at a glance" />
        <div className="route"><Timeline v={v} /><RouteMap v={v} /></div>
      </section>
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

function Journal(c: Ctx) {
  const { v, pic } = c;
  return (
    <>
      <Mast {...c} />
      <section className="headline">
        <span className="stamp">Field notes · {v.destination ?? "Kenya"}</span>
        <h1>My {v.destination ?? "Kenya"} travel journal</h1>
        <p>{v.title} · {v.duration}</p>
      </section>
      <section className="pad" style={{ paddingTop: 0 }}>
        <div className="scrap">
          <div className="card"><div className="eyebrow">01 / Destination</div><figure className="polaroid"><div className="pic" style={{ backgroundImage: cssUrl(pic(0)) }} /><figcaption>Into {v.destination ?? "the wild"}</figcaption></figure><p>{v.summary || v.overview}</p></div>
          <div className="card"><div className="eyebrow">02 / Highlights</div><figure className="polaroid"><div className="pic" style={{ backgroundImage: cssUrl(pic(1)) }} /><figcaption>{v.highlights[0] ?? "Memories to make"}</figcaption></figure><p>{v.highlights.slice(1, 4).join(" · ") || v.style}</p></div>
          <div className="card"><div className="eyebrow">03 / Getting around</div><h3>{routeLabel(v)}</h3><RouteMap v={v} /></div>
          <div className="card"><div className="eyebrow">04 / Budget</div><p className="quote">A wild escape, simply planned.</p><div style={{ marginTop: 16 }}><Price v={v} /></div></div>
        </div>
      </section>
      <section className="pad"><Head eyebrow="05 / The plan" title={`My ${daysWord(v.days).toLowerCase()}-day adventure`} /><DayGrid {...c} /></section>
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

function Luxury(c: Ctx) {
  const { v } = c;
  return (
    <>
      <Mast {...c} />
      <Hero v={v}><Price v={v} /></Hero>
      <Facts v={v} />
      <section className="pad">
        <div className="split">
          <div className="photo" style={{ borderRadius: 18, backgroundImage: cssUrl(c.pic(1)) }} role="img" aria-label={v.title} />
          <div><div className="eyebrow">The experience</div><h2 style={{ margin: "8px 0 14px" }}>An intimate encounter with {v.destination ?? "Kenya"}</h2><p className="intro">{v.overview || v.summary}</p><Highlights v={v} /></div>
        </div>
      </section>
      <section className="pad" style={{ paddingTop: 0 }}><Head eyebrow="Day by day" title="Your itinerary" /><DayGrid {...c} /></section>
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

function Coastal(c: Ctx) {
  const { v } = c;
  return (
    <>
      <Mast {...c} />
      <Hero v={v}><Price v={v} /></Hero>
      <Facts v={v} />
      <section className="pad">
        <div className="split" style={{ marginBottom: 8 }}>
          <div><div className="eyebrow">Trip at a glance</div><h2 style={{ margin: "8px 0 12px" }}>Big skies. Open plains.</h2><p className="intro">{v.overview || v.summary}</p></div>
          <div className="photo" style={{ borderRadius: 22, minHeight: 220, backgroundImage: cssUrl(c.pic(2)) }} role="img" aria-label={v.title} />
        </div>
        <Head eyebrow="Your itinerary" title="A little adventure, every day" />
        <DayGrid {...c} />
      </section>
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

function Corporate(c: Ctx) {
  const { v } = c;
  return (
    <>
      <Mast {...c} />
      <section className="headline">
        <div><div className="eyebrow">Executive summary · {v.duration}</div><h1>{v.title}</h1><p>{v.summary}</p></div>
        <Price v={v} />
      </section>
      <div className="photo" role="img" aria-label={v.title} />
      <Facts v={v} />
      <section className="pad">
        <Head eyebrow="Schedule" title="Daily schedule" />
        <table className="schedule">
          <thead><tr><th>Day</th><th>Route / activity</th><th>Programme</th></tr></thead>
          <tbody>{v.plan.map((d, i) => <tr key={i}><td>{String(d.day).padStart(2, "0")}</td><td><b>{d.title}</b></td><td>{d.text}</td></tr>)}</tbody>
        </table>
      </section>
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

function Poster(c: Ctx & { quick?: boolean }) {
  const { v } = c;
  return (
    <>
      <Mast {...c} />
      <section className="hero">
        <div>
          <div className="eyebrow">{v.duration}{v.style ? ` · ${v.style}` : ""}</div>
          <h1>{c.layout.id === "quick" ? `${daysWord(v.days)} ${v.days === 1 ? "day" : "days"} in ${v.destination ?? "Kenya"}` : (v.destination ?? v.title)}</h1>
        </div>
      </section>
      {!c.quick && <PosterPhotos {...c} />}
      <Facts v={v} />
      <section className="pad">
        <div className="poster-summary">
          <div><div className="eyebrow">Discover the wild</div><h2 style={{ margin: "8px 0 10px" }}>{v.title}</h2><p>{v.summary || v.overview}</p></div>
          <Price v={v} />
        </div>
      </section>
      <section className="pad" style={{ paddingTop: 0 }}><Head eyebrow="Trip highlights" title={`Your ${v.days}-day itinerary`} /><DayGrid {...c} reverse={c.quick} /></section>
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

export function ItineraryDocument({ v, layout, className }: { v: ItineraryView; layout: LayoutId; className?: string }) {
  const meta = LAYOUTS.find((l) => l.id === layout) ?? LAYOUTS[0];
  const all = [v.cover, ...v.photos].filter((x): x is string => !!x);
  const pic = (i: number) => all[i] ?? all[i % Math.max(1, all.length)] ?? FALLBACK[i % FALLBACK.length];
  const style = {
    "--brand": v.colours.primary,
    "--accent": v.colours.accent,
    "--photo": cssUrl(all[0] ?? "/itinerary/savanna.svg"),
    "--road": cssUrl(all[1] ?? all[0] ?? "/itinerary/savanna.svg"),
  } as CSSProperties;
  const c: Ctx = { v, pic, layout: meta };
  const body = { safari: Safari, minimal: Minimal, journal: Journal, luxury: Luxury, coastal: Coastal, corporate: Corporate, poster: Poster, signature: Poster, quick: (x: Ctx) => <Poster {...x} quick /> }[meta.id];
  return (
    <div className={`itin ${meta.id} ${className ?? ""}`} style={style}>
      <main className="sheet">{body(c)}</main>
    </div>
  );
}
