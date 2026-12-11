"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./wander.css";

export type WanderPlace = { slug: string; name: string; capital: string | null; description: string | null; image: string; companies: number; hotels: number; tours: number };
export type WanderTrip = { title: string; href: string; date: string | null; people: number | null; status: string; image: string | null } | null;
export type WanderSaved = { title: string; href: string; image: string | null; count: number } | null;
export type WanderWeather = { temp: number; label: string; place: string } | null;

const I = {
  home: <path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z" fill="currentColor" stroke="none" />,
  explore: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" fill="currentColor" /></>,
  trips: <path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15" />,
  saved: <path d="M20.8 8.6c0 4.5-8.8 10.4-8.8 10.4S3.2 13.1 3.2 8.6a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z" />,
  profile: <><circle cx="12" cy="7" r="4" /><path d="M3 21v-2a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v2" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  pin: <><path d="M12 22s7-8 7-13A7 7 0 0 0 5 9c0 5 7 13 7 13Z" fill="currentColor" stroke="none" /><circle cx="12" cy="9" r="2.5" fill="white" stroke="none" /></>,
  cal: <><rect x="4" y="5" width="16" height="16" rx="2" /><path d="M8 2v6m8-6v6M4 10h16" /></>,
  people: <><circle cx="9" cy="7" r="3" /><path d="M2 21v-2a6 6 0 0 1 12 0v2m2-17a3 3 0 0 1 0 6m1 3a5 5 0 0 1 5 5v2" /></>,
  prev: <path d="M5 5h2v14H5zm14 0L7 12l12 7z" fill="currentColor" stroke="none" />,
  next: <path d="M17 5h2v14h-2zM5 5l12 7-12 7z" fill="currentColor" stroke="none" />,
  heart: <path d="M20.8 8.6c0 4.5-8.8 10.4-8.8 10.4S3.2 13.1 3.2 8.6a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z" fill="currentColor" stroke="none" />,
};
const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
);

const NAV = [
  { href: "/dashboard/customer", label: "Home", d: I.home },
  { href: "/companies", label: "Explore", d: I.explore },
  { href: "/dashboard/customer/enquiries", label: "Trips", d: I.trips },
  { href: "/dashboard/customer/saved", label: "Saved", d: I.saved },
  { href: "/dashboard/customer/account", label: "Profile", d: I.profile },
];

const SERVICES = [
  { href: "/hotels", label: "Hotels", img: "/wander/hotels.webp" },
  { href: "/companies?cat=air-charter", label: "Flights", img: "/wander/flights.webp" },
  { href: "/companies?cat=adventure-tours", label: "Activities", img: "/wander/activities.webp" },
  { href: "/packages", label: "Packages", img: "/wander/packages.webp" },
];

/** The Wander travel dashboard, filled with the traveller's own data and Kenya's counties. */
export function WanderHome({ first, avatar, places, trip, saved, weather, inspiration, sky }: {
  first: string; avatar: string | null; places: WanderPlace[]; trip: WanderTrip; saved: WanderSaved; weather: WanderWeather; inspiration: string; sky: string;
}) {
  const router = useRouter();
  const [sel, setSel] = useState(0);
  const [q, setQ] = useState("");
  const hero = places[sel] ?? places[0];
  const thumbs = places.slice(0, 3);
  const grid = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = places.slice(1, 9);
    return t ? places.filter((p) => `${p.name} ${p.capital ?? ""}`.toLowerCase().includes(t)).slice(0, 4) : list.slice(0, 4);
  }, [places, q]);

  return (
    <div className="wander">
      <main className="canvas">
        <div className="stage">
          <aside className="sidebar" aria-label="Main navigation">
            <Link className="brand" href="/" aria-label="Tour Companies in Kenya home">
              <svg viewBox="0 0 40 24" aria-hidden><path d="M2 14c6-6 12-6 18 0s12 6 18 0" fill="none" stroke="#118743" strokeWidth="3.2" strokeLinecap="round" /><path d="M2 20c6-6 12-6 18 0s12 6 18 0" fill="none" stroke="#cf2028" strokeWidth="3.2" strokeLinecap="round" /></svg>
              <span>TCK</span>
            </Link>
            <nav>
              {NAV.map((n, i) => (
                <Link key={n.href} href={n.href} className={`nav-item${i === 0 ? " active" : ""}`} aria-current={i === 0 ? "page" : undefined}>
                  <Icon d={n.d} /><span>{n.label}</span>
                </Link>
              ))}
            </nav>
          </aside>

          <header className="topbar" id="home">
            <div className="welcome">
              <h1>Hello, {first} <span aria-hidden>👋</span></h1>
              <p>Discover new places, create<br />unforgettable memories.</p>
            </div>
            <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/companies?q=${encodeURIComponent(q.trim())}`); }}>
              <Icon d={I.search} />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search destinations..." aria-label="Search destinations" />
            </form>
            <Link className="avatar" href="/dashboard/customer/account" aria-label="Your profile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {avatar ? <img src={avatar} alt="" /> : <span className="avatar-initials">{first.slice(0, 1).toUpperCase()}</span>}
            </Link>
          </header>

          {hero && (
            <section className="hero" aria-label="Featured destination">
              <svg className="hero-art" viewBox="0 0 476 461" preserveAspectRatio="none" aria-hidden>
                <defs><clipPath id="hero-shape"><path d="M10 57 C20 14 52 23 92 36 C149 55 188 45 228 24 C283 -7 329 -5 346 32 C364 70 338 91 376 106 C401 115 419 101 419 143 C419 176 427 198 443 222 C460 247 442 253 427 270 C412 285 416 308 416 340 L416 380 Q416 414 442 414 L474 414 C459 438 421 447 386 451 C360 456 348 431 328 444 C307 460 284 452 250 444 C204 428 165 431 122 444 C73 458 25 461 10 425 C-2 397 4 357 4 321 L1 234 C-1 195 14 166 14 134 C13 103 1 84 10 57 Z" /></clipPath>
                  <linearGradient id="hero-shade" x1="0" x2="1"><stop offset="0" stopColor="#0b2a1c" stopOpacity=".55" /><stop offset=".6" stopColor="#0b2a1c" stopOpacity="0" /></linearGradient></defs>
                <image key={hero.image} href={hero.image} width="476" height="461" preserveAspectRatio="xMidYMid slice" clipPath="url(#hero-shape)" />
                <rect width="476" height="461" fill="url(#hero-shade)" clipPath="url(#hero-shape)" />
              </svg>
              <div className="hero-copy">
                <div className="eyebrow">Featured destination</div>
                <h2>{hero.name}</h2>
                <h3>Kenya</h3>
                <p>{hero.capital ? <>{hero.capital} County<br /></> : null}{hero.companies} companies · {hero.hotels} hotels</p>
                <Link className="explore-button" href={`/counties/${hero.slug}`}>Explore Now <Icon d={I.arrow} /></Link>
              </div>
              <div className="hero-thumbs">
                {thumbs.map((t, i) => (
                  <button key={t.slug} type="button" className={`thumb${i === sel ? " selected" : ""}`} aria-label={t.name} aria-pressed={i === sel} onClick={() => setSel(i)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={t.image} alt="" />
                  </button>
                ))}
                <Link className="more-thumb" href="/counties" aria-label="More destinations">+</Link>
              </div>
            </section>
          )}

          <div className="hand-note">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/wander/note.webp" alt="Let's Explore" />
          </div>

          <section className="weather" aria-label="Weather">
            <svg className="weather-art" viewBox="0 0 183 235" preserveAspectRatio="none" aria-hidden>
              <defs><clipPath id="weather-shape"><path d="M4 126 C16 100 42 95 62 82 C83 66 74 34 94 13 C114 -9 148 1 163 24 C179 51 184 85 180 118 C177 141 187 170 171 196 C155 227 121 232 87 230 C48 229 13 213 7 187 C-2 158 -3 145 4 126 Z" /></clipPath></defs>
              <image href={sky} width="183" height="235" preserveAspectRatio="xMidYMid slice" clipPath="url(#weather-shape)" />
              <rect width="183" height="235" fill="#0b2a1c" opacity=".18" clipPath="url(#weather-shape)" />
            </svg>
            <div className="weather-copy">
              {weather ? <><strong>{Math.round(weather.temp)}°</strong><span>{weather.label}</span></> : <><strong>—</strong><span>Kenya</span></>}
            </div>
            <div className="weather-location"><Icon d={I.pin} /> {weather?.place ?? "Kenya"}</div>
          </section>

          <section className="trip">
            <div className="section-line"><h2>Upcoming Trip</h2><Link href="/dashboard/customer/enquiries">View All <Icon d={I.arrow} /></Link></div>
            {trip ? (
              <div className="trip-details">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {trip.image ? <img src={trip.image} alt="" /> : <span style={{ width: "7.06522cqw", height: "10.59783cqw", borderRadius: "1.63043cqw", background: "linear-gradient(145deg,#1d9a52,#0b5e33)", flex: "none" }} />}
                <div>
                  <h3>{trip.title}</h3>
                  <p><Icon d={I.cal} /> {trip.date ?? "Date to confirm"}</p>
                  <p><Icon d={I.people} /> {trip.people ? `${trip.people} ${trip.people === 1 ? "Person" : "People"}` : "Travellers to confirm"}</p>
                  <span className="status-pill">{trip.status}</span>
                </div>
                <Link className="trip-arrow" href={trip.href} aria-label="View trip"><Icon d={I.chevron} /></Link>
              </div>
            ) : (
              <p className="trip-empty">No trips yet. <Link href="/packages">Find a tour</Link> and send an enquiry to see it here.</p>
            )}
          </section>

          <section className="popular" id="destinations">
            <div className="popular-head">
              <div><h2>Popular Destinations</h2><p>Handpicked counties for your next adventure.</p></div>
              <Link href="/counties">View All <Icon d={I.arrow} /></Link>
            </div>
            <div className="destination-grid">
              {grid.map((p) => (
                <article className="destination" key={p.slug}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={`${p.name} landscape`} loading="lazy" />
                  <div className="dest-info">
                    <strong>{p.name}</strong>
                    <small>Kenya</small>
                    <span className="rating"><b style={{ color: "#118743" }}>●</b> {p.companies} companies</span>
                    <Link className="round-arrow" href={`/counties/${p.slug}`} aria-label={`Explore ${p.name}`}><Icon d={I.chevron} /></Link>
                  </div>
                </article>
              ))}
            </div>
            {grid.length === 0 && <p className="empty">No destinations match your search. Press Enter to search all companies.</p>}
          </section>

          <section className="inspiration">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={inspiration} alt="Acacia tree on the Kenyan savanna" />
            <div className="inspiration-copy" style={{ color: "#fff", textShadow: "0 0.2cqw 0.8cqw #0b2a1c99" }}>
              <h2>Travel Inspiration</h2>
              <blockquote>“ Collect moments,<br />&nbsp;&nbsp; not things.”</blockquote>
              <p style={{ color: "#e8f5ec" }}>— Unknown</p>
            </div>
          </section>

          <section className="services" aria-label="Travel services">
            {SERVICES.map((s) => (
              <Link className="service" key={s.label} href={s.href}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.img} alt="" /><span>{s.label}</span>
              </Link>
            ))}
          </section>

          <section className="map-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/wander/map.webp" alt="Illustrated map" />
            <div className="map-copy">
              <h2>Explore the Map</h2>
              <p>Find tour companies<br />across Kenya.</p>
              <Link href="/companies?view=map">View Map <Icon d={I.arrow} /></Link>
            </div>
          </section>

          <section className="music" aria-label="Saved for later">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {saved?.image ? <img src={saved.image} alt="" /> : <span style={{ width: "8.01630cqw", height: "7.20109cqw", borderRadius: "1.63043cqw", background: "linear-gradient(145deg,#1d9a52,#0b5e33)", flex: "none" }} />}
            <div className="music-info">
              <strong>{saved ? (saved.title.length > 22 ? saved.title.slice(0, 21) + "…" : saved.title) : "Nothing saved yet"}</strong>
              <small>{saved ? `${saved.count} saved for later` : "Tap ♥ on any listing"}</small>
              <div className="progress"><span style={{ width: `${Math.min(100, (saved?.count ?? 0) * 10)}%` }} /></div>
            </div>
            <div className="music-controls">
              <Link href="/packages" aria-label="Browse tours"><Icon d={I.prev} /></Link>
              <Link className="play" href={saved?.href ?? "/dashboard/customer/saved"} aria-label="Open saved"><Icon d={I.heart} /></Link>
              <Link href="/dashboard/customer/saved" aria-label="All saved"><Icon d={I.next} /></Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
