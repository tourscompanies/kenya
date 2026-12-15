import "./itinerary.css";
import type { CSSProperties, ReactNode } from "react";
import type { ItineraryView, LayoutId } from "@/lib/itinerary-html/data";
import { LAYOUTS } from "@/lib/itinerary-html/data";
import { KenyaRouteMap, dayLabel } from "./kenya-route-map";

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
  bed: "M2 18V6m0 8h20v4M2 10h7a3 3 0 0 1 3 3v1m10 0v-2a4 4 0 0 0-4-4h-6M6 10.5a1.5 1.5 0 1 0 0-3",
  meal: "M7 3v8m-3-8v5a3 3 0 0 0 6 0V3M7 11v10m10-18c-2 1-3 3.5-3 7h3v11m0-18v18",
  users: "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1m7-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 9v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
};

type Ctx = { v: ItineraryView; pic: (i: number) => string; layout: (typeof LAYOUTS)[number] };

function Mast({ v, layout }: Ctx) {
  return (
    <header className="mast">
      <div className="brand">
        {/* eslint-disable-next-line @next/next/no-img-element -- printed document: a plain img keeps the logo in the PDF */}
        <span className={`mark ${v.company.logo ? "has-logo" : ""}`} aria-hidden="true">{v.company.logo ? <img src={v.company.logo} alt="" /> : v.company.name.slice(0, 1).toUpperCase()}</span>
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
const routeLabel = (v: ItineraryView) => {
  const r = v.route.path.map((i) => v.route.stops[i]?.name).filter(Boolean);
  if (r.length > 1) return r.length > 4 ? `${r[0]} → … → ${r[r.length - 1]}` : r.join(" → ");
  return v.destination ?? "";
};

const MEAL_SHORT = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" } as const;
/** Where the night is spent and which meals are included, under a day's text. */
function DayMeta({ d }: { d: ItineraryView["plan"][number] }) {
  if (!d.stay && !d.meals.length) return null;
  return (
    <p className="daymeta">
      {d.stay && <span className="dm-stay"><Ico d={ICONS.bed} />{d.stay}</span>}
      {d.meals.length > 0 && <span className="dm-meals"><Ico d={ICONS.meal} />{d.meals.map((m) => MEAL_SHORT[m]).join(" · ")}</span>}
    </p>
  );
}

/** Day by day as a timeline: numbered marker, the day's story and a photo. */
function DayRows({ v, pic }: Ctx) {
  const photo = (i: number) => v.dayPhotos[i] ?? pic(i + 1);
  return (
    <ol className="days">
      {v.plan.map((d, i) => (
        <li key={i} className="drow">
          <div className="dmark" aria-hidden="true"><span>Day</span><b>{String(d.day).padStart(2, "0")}</b></div>
          <div className="dtext"><h3>{d.title}</h3>{d.text && <p>{d.text}</p>}<DayMeta d={d} /></div>
          <div className="dpic" role="img" aria-label={`Day ${d.day}: ${d.title}`} data-slot={`day-${i}`} style={{ backgroundImage: cssUrl(photo(i)) }} />
        </li>
      ))}
    </ol>
  );
}

/** The story of the trip beside an "at a glance" card of highlights. */
function Overview({ v, title }: { v: ItineraryView; title: string }) {
  const story = v.overview || v.summary;
  const glance = v.highlights.length ? v.highlights.slice(0, 6) : v.plan.slice(0, 5).map((d) => d.title);
  return (
    <div className="overview">
      <div>
        <div className="eyebrow">About this trip</div>
        <h2 style={{ margin: "6px 0 12px" }}>{title}</h2>
        {story && <p className="intro lede">{story}</p>}
      </div>
      <aside className="glance">
        <h3>At a glance</h3>
        <ul>{glance.map((g) => <li key={g}>{g}</li>)}</ul>
        {(v.groupMax || v.minAge) && <p className="small" style={{ marginTop: 8 }}>{[v.groupMax ? `Up to ${v.groupMax} travellers` : null, v.minAge ? `Minimum age ${v.minAge}` : null].filter(Boolean).join(" · ")}</p>}
      </aside>
    </div>
  );
}

/** Full-bleed photo cover with the company bar on top and the title, price and facts over the photo. */
function Cover(c: Ctx & { title?: string; price?: boolean; summary?: boolean; facts?: boolean }) {
  const { v } = c;
  return (
    <section className="cover" data-slot={c.layout.id === "signature" ? "feature" : "cover"}>
      <Mast {...c} />
      <div>
        <div className="cover-body">
          <div className="eyebrow">{[v.destination ?? "Kenya", v.style].filter(Boolean).join(" · ")}</div>
          <div className="cover-row">
            <div>
              <h1>{c.title ?? v.title}</h1>
              {c.summary !== false && v.summary && <p>{v.summary}</p>}
            </div>
            {c.price !== false && <Price v={v} />}
          </div>
        </div>
        {c.facts !== false && <Facts v={v} />}
      </div>
    </section>
  );
}

function DayGrid({ v, pic, reverse }: Ctx & { reverse?: boolean }) {
  const photo = (i: number) => v.dayPhotos[i] ?? pic(i + 1);
  const cols = v.plan.length === 4 ? 4 : v.plan.length === 2 ? 2 : 3;
  return (
    <div className="daygrid" style={{ "--cols": cols } as CSSProperties}>
      {v.plan.map((d, i) => (
        <article key={i} className="day">
          {!reverse && <div className="pic" role="img" aria-label={`Day ${d.day}`} data-slot={`day-${i}`} style={{ backgroundImage: cssUrl(photo(i)) }} />}
          <div className="daybody">
            <div className="daynum">Day {String(d.day).padStart(2, "0")}</div>
            <h3>{d.title}</h3>
            {d.text && <p>{d.text}</p>}
            <DayMeta d={d} />
          </div>
          {reverse && <div className="pic" role="img" aria-label={`Day ${d.day}`} data-slot={`day-${i}`} style={{ backgroundImage: cssUrl(photo(i)) }} />}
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
  return <section className="pad details"><Head eyebrow="The details" title="What’s included" /><Lists v={c.v} /></section>;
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

/** The trip on the map of Kenya. */
function RouteMap({ v }: { v: ItineraryView }) {
  return (
    <figure className="mapfig">
      <KenyaRouteMap stops={v.route.stops} path={v.route.path} full={v.route.stops.length === 0} map={v.map} />
    </figure>
  );
}

/** Map beside the list of stops. Hidden when no Kenyan places were found. */
function RouteSection({ v, eyebrow = "Getting around" }: { v: ItineraryView; eyebrow?: string }) {
  const { stops, path } = v.route;
  if (!stops.length) return null;
  const back = path.length > 1 && path[0] === path[path.length - 1];
  return (
    <section className="pad routesec">
      <Head eyebrow={eyebrow} title="Your route" aside={<span className="small">{stops.length} {stops.length === 1 ? "stop" : "stops"}{back ? ` · round trip from ${stops[0].name}` : ""}</span>} />
      <div className="routegrid">
        <RouteMap v={v} />
        <ol className="stops">
          {stops.map((s, i) => (
            <li key={s.name}>
              <span className={`snum ${i === 0 ? "start" : i === stops.length - 1 && stops.length > 1 ? "end" : ""}`}><i>{i + 1}</i></span>
              <div><b>{s.name}</b>{s.days.length > 0 && <small>{dayLabel(s.days)}</small>}</div>
            </li>
          ))}
          {back && <li className="back"><span className="snum start"><i>1</i></span><div><b>Back to {stops[0].name}</b><small>End of the trip</small></div></li>}
        </ol>
      </div>
    </section>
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

function PosterPhotos({ v, pic }: Ctx) {
  const labels = v.plan.slice(0, 3).map((d) => d.title);
  return (
    <div className="posterphotos">
      {[0, 1, 2].map((i) => <figure key={i}><div className="pic" data-slot={`day-${i}`} style={{ backgroundImage: cssUrl(v.dayPhotos[i] ?? pic(i + 1)) }} /><figcaption>{labels[i] ?? v.destination ?? "Kenya"}</figcaption></figure>)}
    </div>
  );
}

/* ---------- the nine layouts ---------- */
const journeyTitle = (v: ItineraryView) => `${daysWord(v.days)} ${v.days === 1 ? "day" : "days"} in the wild`;

function Safari(c: Ctx) {
  const { v } = c;
  return (
    <>
      <Cover {...c} />
      <section className="pad"><Overview v={v} title={journeyTitle(v)} /></section>
      <section className="pad"><Head eyebrow="Day by day" title="Your itinerary" aside={<span className="small">{routeLabel(v)}</span>} /><DayRows {...c} /></section>
      <RouteSection v={v} />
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
          <h1 style={{ marginTop: 10 }}>{first}.<br /><span>{rest.length ? rest.join(", ") : "Made simple."}</span></h1>
          <p><b>{v.title}</b>{v.summary ? ` · ${v.summary}` : ""}</p>
        </div>
        <Price v={v} />
      </section>
      <div className="photo" role="img" aria-label={v.title} data-slot="feature" />
      <Facts v={v} />
      <section className="pad"><Overview v={v} title="The trip in brief" /></section>
      <section className="pad">
        <Head eyebrow="Day by day" title="Your route at a glance" />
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
          <div className="card"><div className="eyebrow">01 / Destination</div><figure className="polaroid"><div className="pic" data-slot="cover" style={{ backgroundImage: cssUrl(pic(0)) }} /><figcaption>Into {v.destination ?? "the wild"}</figcaption></figure><p>{v.summary || v.overview}</p></div>
          <div className="card"><div className="eyebrow">02 / Highlights</div><figure className="polaroid"><div className="pic" data-slot="feature" style={{ backgroundImage: "var(--feature)" }} /><figcaption>{v.highlights[0] ?? "Memories to make"}</figcaption></figure><p>{v.highlights.slice(1, 4).join(" · ") || v.style}</p></div>
          <div className="card"><div className="eyebrow">03 / Getting around</div><h3 style={{ marginTop: 6 }}>{routeLabel(v)}</h3><RouteMap v={v} /></div>
          <div className="card"><div className="eyebrow">04 / Budget</div><p className="quote" style={{ margin: "8px 0 14px" }}>A wild escape, simply planned.</p><Price v={v} /></div>
        </div>
      </section>
      <section className="pad"><Head eyebrow="05 / The plan" title={`My ${daysWord(v.days).toLowerCase()}-day adventure`} /><DayRows {...c} /></section>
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
      <Cover {...c} />
      <section className="pad"><Overview v={v} title={`An intimate encounter with ${v.destination ?? "Kenya"}`} /></section>
      <section className="pad"><Head eyebrow="Day by day" title="Your itinerary" /><DayRows {...c} /></section>
      <RouteSection v={v} />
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
      <Cover {...c} />
      <section className="pad"><Overview v={v} title="Big skies. Open plains." /></section>
      <section className="pad"><Head eyebrow="Your itinerary" title="A little adventure, every day" aside={<span className="small">{routeLabel(v)}</span>} /><DayGrid {...c} /></section>
      <RouteSection v={v} />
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
        <div><div className="eyebrow">Executive summary · {v.duration}</div><h1 style={{ marginTop: 10 }}>{v.title}</h1><p>{v.summary}</p></div>
        <Price v={v} />
      </section>
      <div className="photo" role="img" aria-label={v.title} data-slot="feature" />
      <Facts v={v} />
      <section className="pad"><Overview v={v} title="Programme overview" /></section>
      <section className="pad">
        <Head eyebrow="Schedule" title="Daily schedule" />
        <table className="schedule">
          <thead><tr><th>Day</th><th>Route / activity</th><th>Programme</th></tr></thead>
          <tbody>{v.plan.map((d, i) => <tr key={i}><td>{String(d.day).padStart(2, "0")}</td><td><b>{d.title}</b></td><td>{d.text}<DayMeta d={d} /></td></tr>)}</tbody>
        </table>
      </section>
      <RouteSection v={v} />
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

function Poster(c: Ctx & { quick?: boolean }) {
  const { v } = c;
  const big = c.layout.id === "quick" ? `${daysWord(v.days)} ${v.days === 1 ? "day" : "days"} in ${v.destination ?? "Kenya"}` : (v.destination ?? v.title);
  return (
    <>
      <Cover {...c} title={big} price={false} summary={false} facts={!!c.quick} />
      {!c.quick && <><PosterPhotos {...c} /><div className="poster-facts"><Facts v={v} /></div></>}
      <section className="pad">
        <div className="poster-summary">
          <div><div className="eyebrow">Discover the wild</div><h2 style={{ margin: "6px 0 8px" }}>{v.title}</h2><p className="intro">{v.summary || v.overview}</p><Highlights v={v} /></div>
          <Price v={v} />
        </div>
      </section>
      <section className="pad"><Head eyebrow="Trip highlights" title={`Your ${v.days}-day itinerary`} /><DayGrid {...c} reverse={c.quick} /></section>
      <RouteSection v={v} />
      <Details {...c} />
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

/** Paper colour per layout (matches --paper in itinerary.css). Colours are validated hex values. */
/* ---------- 10. Travel Planner: script headings, photo collage, schedule pills, polaroid days ---------- */
function Planner(c: Ctx) {
  const { v, pic } = c;
  const photo = (i: number) => v.dayPhotos[i] ?? pic(i + 1);
  const place = (v.destination ?? "Kenya").split(/,\s*/)[0];
  // Trip overview: the route's stops (or the days) down a line, each with a round photo.
  const overview = v.route.stops.length > 1
    ? v.route.stops.map((s, i) => ({ name: s.name, sub: s.days.length ? (s.days.length > 1 ? `Days ${s.days[0]}–${s.days[s.days.length - 1]}` : `Day ${s.days[0]}`) : "", img: photo(Math.max(0, (s.days[0] ?? i + 1) - 1)) }))
    : v.plan.slice(0, 6).map((d, i) => ({ name: d.title, sub: `Day ${d.day}`, img: photo(i) }));
  return (
    <>
      <section className="pl-cover">
        <div className="pl-collage">
          <div className="pl-ph big" data-slot="cover" style={{ backgroundImage: cssUrl(pic(0)) }} />
          <div className="pl-ph" data-slot="feature" style={{ backgroundImage: "var(--feature)" }} />
          <div className="pl-ph" data-slot="day-1" style={{ backgroundImage: cssUrl(photo(1)) }} />
        </div>
        <div className="pl-title">
          <span className="pl-script">{v.style ?? "Safari"} itinerary</span>
          <h1>{place}</h1>
          <span className="pl-pill">{v.duration}{v.price ? ` · from ${v.price}` : ""}</span>
        </div>
        <Mast {...c} />
      </section>

      <section className="pad pl-intro">
        <div>
          <span className="pl-tab">Trip overview</span>
          <h2 className="pl-script-h">{v.title}</h2>
          {(v.summary || v.overview) && <p className="intro">{v.summary || v.overview}</p>}
          <Highlights v={v} />
        </div>
        <ol className="pl-stops">
          {overview.map((o, i) => (
            <li key={i} className={i % 2 ? "r" : ""}>
              <span className="pl-dot" style={{ backgroundImage: cssUrl(o.img) }} />
              <span className="pl-stop-text"><b>{o.name}</b>{o.sub && <small>{o.sub}</small>}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="pad">
        <span className="pl-tab">Daily schedule</span>
        <ol className="pl-sched">
          {v.plan.map((d) => <li key={d.day}><span>Day {d.day}</span>{d.title}</li>)}
        </ol>
      </section>

      <section className="pad pl-dayblock">
        <ol className="pl-days">
          {v.plan.map((d, i) => (
            <li key={d.day} className={`pl-day ${i % 2 ? "alt" : ""}`}>
              <div className="pl-daytext">
                <h3 className="pl-dayh">Day {d.day}</h3>
                <span className="pl-pill">{d.title}</span>
                {d.text && <p>{d.text}</p>}
                <DayMeta d={d} />
              </div>
              <div className="pl-polas" aria-hidden="true">
                <figure data-slot={`day-${i}`} style={{ backgroundImage: cssUrl(photo(i)) }} />
                <figure style={{ backgroundImage: cssUrl(v.dayPhotos[i] ? pic(i + 2) : photo(i + 1)) }} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <RouteSection v={v} eyebrow="Route" />
      <Details {...c} />
      <section className="pad pl-notes"><span className="pl-tab">My notes</span><div className="pl-lines" /></section>
      <Booking v={v} />
      <Footer {...c} />
    </>
  );
}

const PAPER: Record<LayoutId, string> = {
  safari: "#fbf8f0", minimal: "#ffffff", coastal: "#ffffff", corporate: "#ffffff",
  journal: "color-mix(in oklab, ACCENT 5%, #fffaf0)", luxury: "color-mix(in oklab, ACCENT 4%, #faf6ec)",
  poster: "#fffdf6", signature: "#fffdf6", quick: "#fffdf6", planner: "#ffffff",
};

/** `print`: this is the page being printed (not a small preview), so it may set the printed page colour. */
export function ItineraryDocument({ v, layout, className, print }: { v: ItineraryView; layout: LayoutId; className?: string; print?: boolean }) {
  const meta = LAYOUTS.find((l) => l.id === layout) ?? LAYOUTS[0];
  const all = [v.cover, ...v.photos].filter((x): x is string => !!x);
  const pic = (i: number) => all[i] ?? all[i % Math.max(1, all.length)] ?? FALLBACK[i % FALLBACK.length];
  const style = {
    "--brand": v.colours.primary,
    "--accent": v.colours.accent,
    "--photo": cssUrl(all[0] ?? "/itinerary/savanna.svg"),
    "--road": cssUrl(v.feature ?? all[1] ?? all[0] ?? "/itinerary/savanna.svg"),
    "--feature": cssUrl(v.feature ?? all[1] ?? all[0] ?? "/itinerary/wildlife.svg"),
  } as CSSProperties;
  const c: Ctx = { v, pic, layout: meta };
  const body = { safari: Safari, minimal: Minimal, journal: Journal, luxury: Luxury, coastal: Coastal, corporate: Corporate, poster: Poster, signature: Poster, quick: (x: Ctx) => <Poster {...x} quick />, planner: Planner }[meta.id];
  // While printing, the paper colour also fills the page margins, so every A4 page is one colour edge to edge.
  const paper = PAPER[meta.id].replace(/BRAND/g, v.colours.primary).replace(/ACCENT/g, v.colours.accent);
  return (
    <div className={`itin ${meta.id} ${className ?? ""}`} style={style} data-print-source={print ? "" : undefined}>
      {print && <style>{`@media print { html, body { background: ${paper} !important; } }`}</style>}
      <main className="sheet">{body(c)}</main>
    </div>
  );
}
