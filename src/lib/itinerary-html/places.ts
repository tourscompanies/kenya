/**
 * Kenyan places an itinerary route can stop at, with coordinates for the route map.
 * `names[0]` is the label shown on the map; the rest are other ways people write it.
 */
export type Place = { names: string[]; lat: number; lng: number };

export const PLACES: Place[] = [
  { names: ["Nairobi", "JKIA", "Nairobi National Park", "Karen", "Wilson Airport"], lat: -1.286, lng: 36.817 },
  { names: ["Nanyuki"], lat: 0.017, lng: 37.073 },
  { names: ["Samburu", "Samburu National Reserve", "Buffalo Springs"], lat: 0.57, lng: 37.53 },
  { names: ["Shaba", "Shaba National Reserve"], lat: 0.66, lng: 37.85 },
  { names: ["Ol Pejeta", "Ol Pejeta Conservancy", "Sweetwaters"], lat: -0.005, lng: 36.9 },
  { names: ["Lewa", "Lewa Conservancy", "Lewa Wildlife Conservancy"], lat: 0.2, lng: 37.42 },
  { names: ["Laikipia"], lat: 0.36, lng: 36.85 },
  { names: ["Mount Kenya", "Mt Kenya", "Mt. Kenya", "Mount Kenya National Park"], lat: -0.152, lng: 37.308 },
  { names: ["Naro Moru", "Naromoru"], lat: -0.17, lng: 37.02 },
  { names: ["Nyeri"], lat: -0.42, lng: 36.95 },
  { names: ["Aberdares", "Aberdare", "Aberdare National Park", "The Ark", "Treetops"], lat: -0.4, lng: 36.72 },
  { names: ["Nyahururu", "Thomson's Falls", "Thomson Falls"], lat: 0.04, lng: 36.36 },
  { names: ["Meru National Park"], lat: 0.12, lng: 38.2 },
  { names: ["Meru"], lat: 0.05, lng: 37.65 },
  { names: ["Isiolo"], lat: 0.35, lng: 37.58 },
  { names: ["Marsabit"], lat: 2.33, lng: 37.99 },
  { names: ["Lake Turkana", "Turkana", "Loiyangalani"], lat: 2.76, lng: 36.72 },
  { names: ["Naivasha", "Lake Naivasha", "Crescent Island"], lat: -0.77, lng: 36.38 },
  { names: ["Hell's Gate", "Hells Gate", "Hell’s Gate"], lat: -0.91, lng: 36.32 },
  { names: ["Lake Elementaita", "Elementaita"], lat: -0.45, lng: 36.25 },
  { names: ["Lake Nakuru", "Lake Nakuru National Park"], lat: -0.36, lng: 36.09 },
  { names: ["Nakuru"], lat: -0.3, lng: 36.07 },
  { names: ["Lake Bogoria", "Bogoria"], lat: 0.25, lng: 36.1 },
  { names: ["Lake Baringo", "Baringo"], lat: 0.63, lng: 36.08 },
  { names: ["Maasai Mara", "Masai Mara", "Mara", "Maasai Mara National Reserve", "Mara Triangle", "Mara North", "Olare Motorogi", "Naboisho"], lat: -1.49, lng: 35.14 },
  { names: ["Narok"], lat: -1.08, lng: 35.87 },
  { names: ["Loita Hills", "Loita"], lat: -1.7, lng: 35.8 },
  { names: ["Lake Magadi", "Magadi"], lat: -1.9, lng: 36.28 },
  { names: ["Kajiado"], lat: -1.85, lng: 36.78 },
  { names: ["Ngong Hills", "Ngong"], lat: -1.4, lng: 36.65 },
  { names: ["Limuru"], lat: -1.1, lng: 36.64 },
  { names: ["Thika"], lat: -1.03, lng: 37.07 },
  { names: ["Machakos"], lat: -1.52, lng: 37.26 },
  { names: ["Amboseli", "Amboseli National Park", "Kimana"], lat: -2.65, lng: 37.26 },
  { names: ["Namanga"], lat: -2.55, lng: 36.79 },
  { names: ["Chyulu Hills", "Chyulu"], lat: -2.6, lng: 37.85 },
  { names: ["Tsavo West", "Tsavo West National Park", "Kilaguni", "Mzima Springs"], lat: -2.95, lng: 38.1 },
  { names: ["Tsavo East", "Tsavo East National Park", "Voi"], lat: -3.0, lng: 38.65 },
  { names: ["Tsavo"], lat: -3.0, lng: 38.4 },
  { names: ["Taita Hills", "Taita", "Saltlick", "Salt Lick", "Lumo"], lat: -3.45, lng: 38.35 },
  { names: ["Mombasa", "Moi International Airport"], lat: -4.04, lng: 39.67 },
  { names: ["Diani", "Diani Beach", "Ukunda", "Galu"], lat: -4.32, lng: 39.58 },
  { names: ["Shimba Hills", "Shimba"], lat: -4.25, lng: 39.4 },
  { names: ["Wasini", "Kisite", "Kisite-Mpunguti", "Shimoni"], lat: -4.65, lng: 39.37 },
  { names: ["Kilifi"], lat: -3.63, lng: 39.85 },
  { names: ["Watamu"], lat: -3.35, lng: 40.02 },
  { names: ["Malindi"], lat: -3.22, lng: 40.12 },
  { names: ["Lamu", "Shela", "Manda"], lat: -2.27, lng: 40.9 },
  { names: ["Kisumu", "Lake Victoria"], lat: -0.09, lng: 34.77 },
  { names: ["Rusinga Island", "Rusinga", "Mfangano"], lat: -0.4, lng: 34.17 },
  { names: ["Ruma National Park", "Ruma"], lat: -0.65, lng: 34.3 },
  { names: ["Kisii"], lat: -0.68, lng: 34.77 },
  { names: ["Kericho"], lat: -0.37, lng: 35.28 },
  { names: ["Kakamega", "Kakamega Forest"], lat: 0.28, lng: 34.86 },
  { names: ["Eldoret"], lat: 0.51, lng: 35.27 },
  { names: ["Iten", "Kerio Valley"], lat: 0.67, lng: 35.51 },
  { names: ["Kitale", "Saiwa Swamp"], lat: 1.02, lng: 35.0 },
  { names: ["Mount Elgon", "Mt Elgon", "Mt. Elgon"], lat: 1.13, lng: 34.6 },
  { names: ["Embu"], lat: -0.53, lng: 37.45 },
  { names: ["Garissa"], lat: -0.45, lng: 39.65 },
  { names: ["Kitui"], lat: -1.37, lng: 38.01 },
  { names: ["Lodwar"], lat: 3.12, lng: 35.6 },
  { names: ["Maralal"], lat: 1.1, lng: 36.7 },
];

/** Places outside Kenya that trips often combine with Kenya, and gateway cities. Shown on the world map. */
export const WORLD_PLACES: Place[] = [
  { names: ["Zanzibar", "Stone Town", "Nungwi"], lat: -6.16, lng: 39.19 },
  { names: ["Dar es Salaam"], lat: -6.79, lng: 39.21 },
  { names: ["Arusha"], lat: -3.37, lng: 36.68 },
  { names: ["Serengeti", "Serengeti National Park"], lat: -2.33, lng: 34.83 },
  { names: ["Ngorongoro", "Ngorongoro Crater"], lat: -3.18, lng: 35.55 },
  { names: ["Tarangire", "Tarangire National Park"], lat: -3.85, lng: 36.0 },
  { names: ["Lake Manyara"], lat: -3.5, lng: 35.83 },
  { names: ["Moshi", "Mount Kilimanjaro", "Kilimanjaro", "Mt Kilimanjaro"], lat: -3.07, lng: 37.36 },
  { names: ["Kigali"], lat: -1.95, lng: 30.06 },
  { names: ["Volcanoes National Park", "Musanze"], lat: -1.48, lng: 29.53 },
  { names: ["Bwindi", "Bwindi Impenetrable Forest"], lat: -1.05, lng: 29.7 },
  { names: ["Kampala"], lat: 0.35, lng: 32.58 },
  { names: ["Entebbe"], lat: 0.05, lng: 32.46 },
  { names: ["Murchison Falls"], lat: 2.28, lng: 31.8 },
  { names: ["Queen Elizabeth National Park"], lat: -0.2, lng: 30.0 },
  { names: ["Addis Ababa"], lat: 9.03, lng: 38.74 },
  { names: ["Victoria Falls", "Livingstone"], lat: -17.92, lng: 25.86 },
  { names: ["Okavango Delta", "Maun"], lat: -19.3, lng: 22.9 },
  { names: ["Kruger", "Kruger National Park"], lat: -24.0, lng: 31.5 },
  { names: ["Cape Town"], lat: -33.92, lng: 18.42 },
  { names: ["Johannesburg"], lat: -26.2, lng: 28.05 },
  { names: ["Windhoek"], lat: -22.56, lng: 17.08 },
  { names: ["Lusaka"], lat: -15.39, lng: 28.32 },
  { names: ["Harare"], lat: -17.83, lng: 31.05 },
  { names: ["Lilongwe", "Lake Malawi"], lat: -13.96, lng: 33.79 },
  { names: ["Antananarivo", "Madagascar"], lat: -18.88, lng: 47.51 },
  { names: ["Seychelles", "Mahé", "Mahe"], lat: -4.68, lng: 55.49 },
  { names: ["Mauritius"], lat: -20.16, lng: 57.5 },
  { names: ["Cairo"], lat: 30.04, lng: 31.24 },
  { names: ["Marrakech"], lat: 31.63, lng: -8.0 },
  { names: ["Lagos"], lat: 6.52, lng: 3.38 },
  { names: ["Accra"], lat: 5.6, lng: -0.19 },
  { names: ["Dubai"], lat: 25.2, lng: 55.27 },
  { names: ["Doha"], lat: 25.29, lng: 51.53 },
  { names: ["Istanbul"], lat: 41.01, lng: 28.98 },
  { names: ["London"], lat: 51.51, lng: -0.13 },
  { names: ["Paris"], lat: 48.86, lng: 2.35 },
  { names: ["Amsterdam"], lat: 52.37, lng: 4.9 },
  { names: ["Frankfurt"], lat: 50.11, lng: 8.68 },
  { names: ["Rome"], lat: 41.9, lng: 12.5 },
  { names: ["Zurich"], lat: 47.37, lng: 8.54 },
  { names: ["New York"], lat: 40.71, lng: -74.0 },
  { names: ["Toronto"], lat: 43.65, lng: -79.38 },
  { names: ["Mumbai"], lat: 19.08, lng: 72.88 },
  { names: ["Delhi", "New Delhi"], lat: 28.61, lng: 77.21 },
  { names: ["Beijing"], lat: 39.9, lng: 116.4 },
  { names: ["Shanghai"], lat: 31.23, lng: 121.47 },
  { names: ["Bangkok"], lat: 13.76, lng: 100.5 },
  { names: ["Singapore"], lat: 1.35, lng: 103.82 },
  { names: ["Tokyo"], lat: 35.68, lng: 139.69 },
  { names: ["Sydney"], lat: -33.87, lng: 151.21 },
];

/** True when a point is in or right around Kenya (the Kenya map shows it). */
export const isInKenya = (lat: number, lng: number) => lat >= -5.2 && lat <= 5.6 && lng >= 33.5 && lng <= 42.2;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

/** Every alias, longest first, so "Lake Nakuru" wins over "Nakuru" and "Tsavo West" over "Tsavo". */
const ALIASES = [...PLACES, ...WORLD_PLACES].flatMap((p) => p.names.map((n) => ({ n: norm(n), p }))).sort((a, b) => b.n.length - a.n.length);

/*
 * Custom places: a stop the list doesn't know can carry its own position, written "Name|lat|lng"
 * (e.g. "Ol Donyo Lodge|-2.62|37.75"). Any position on the world map is accepted.
 */
export function parseCustom(entry: string): Place | null {
  const m = /^(.{1,60}?)\|(-?\d{1,2}(?:\.\d+)?)\|(-?\d{1,3}(?:\.\d+)?)$/.exec(entry.trim());
  if (!m) return null;
  const lat = Number(m[2]), lng = Number(m[3]);
  return lat >= -60 && lat <= 84 && lng >= -180 && lng <= 180 ? { names: [m[1].trim()], lat, lng } : null;
}
export const customStop = (name: string, lat: number, lng: number) => `${name.replace(/\|/g, " ").trim().slice(0, 60)}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
/** The label to show for a stop (without any coordinates). */
export const stopName = (entry: string) => entry.split("|")[0].trim();

/** The place a name refers to, if we know it (or the position given with a custom place). */
export function findPlace(name: string): Place | null {
  if (name.includes("|")) return parseCustom(name);
  const n = norm(name);
  return ALIASES.find((a) => a.n === n)?.p ?? null;
}

/** Places mentioned in a piece of text, in the order they appear. */
export function placesIn(text: string): Place[] {
  let t = ` ${norm(text)} `;
  const hits: { at: number; p: Place }[] = [];
  for (const a of ALIASES) {
    const re = new RegExp(`(^|[^a-z])${esc(a.n)}(?=[^a-z]|$)`, "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      hits.push({ at: m.index, p: a.p });
      // Blank the match out so a shorter alias inside it ("Nakuru" in "Lake Nakuru") is not counted again.
      t = t.slice(0, m.index + 1) + " ".repeat(a.n.length) + t.slice(m.index + 1 + a.n.length);
    }
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.p);
}

export type RouteStop = { name: string; lat: number; lng: number; days: number[] };

/**
 * The trip's route for the map: the company's own list of stops when it set one, otherwise the places
 * named in each day's title (then its text), in order. Consecutive repeats are merged.
 * A stop visited twice (a return to Nairobi) appears twice in `path` but once in `stops`.
 */
export function buildRoute(plan: { day: number; title: string; text: string }[], custom: string[] | null | undefined, destination: string | null) {
  const seq: { p: Place }[] = [];
  const push = (p: Place) => { if (seq.at(-1)?.p !== p) seq.push({ p }); };
  const own = (custom ?? []).map((n) => n.trim()).filter(Boolean);
  const unknown: string[] = [];
  if (own.length) {
    const seen = new Map<string, Place>();
    for (const n of own) {
      const found = findPlace(n);
      // The same custom place used twice (e.g. a return) should be one stop.
      const p = found && n.includes("|") ? (seen.get(norm(stopName(n))) ?? (seen.set(norm(stopName(n)), found), found)) : found;
      if (!p) { unknown.push(stopName(n)); continue; }
      push(p);
    }
  } else {
    for (const d of plan) {
      const inTitle = placesIn(d.title);
      (inTitle.length ? inTitle : placesIn(d.text).slice(0, 2)).forEach((p) => push(p));
    }
    if (seq.length === 0 && destination) placesIn(destination).forEach((p) => push(p));
  }
  const places = Array.from(new Set(seq.map((x) => x.p)));
  const mentions = plan.map((d) => ({ day: d.day, ps: placesIn(`${d.title} ${d.text}`), text: norm(`${d.title} ${d.text}`) }));
  const known = new Set([...PLACES, ...WORLD_PLACES]);
  const stops: RouteStop[] = places.map((p) => ({
    name: p.names[0], lat: p.lat, lng: p.lng,
    days: mentions.filter((m) => (known.has(p) ? m.ps.includes(p) : m.text.includes(norm(p.names[0])))).map((m) => m.day),
  }));
  const path = seq.map((x) => places.indexOf(x.p));
  return { stops, path, unknown, custom: own.length > 0 };
}

/** Place names for the route editor's suggestions. */
export const PLACE_NAMES = [...PLACES, ...WORLD_PLACES].map((p) => p.names[0]).sort();
