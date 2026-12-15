import { KENYA_COUNTIES, KENYA_VIEWBOX, project } from "@/lib/itinerary-html/kenya-map";
import { WORLD_COUNTRIES, WORLD_VIEWBOX, projectWorld } from "@/lib/itinerary-html/world-map";
import type { RouteStop } from "@/lib/itinerary-html/places";

export type MapKind = "kenya" | "world";

/*
 * Kenya with its 47 counties, the trip's stops as numbered pins and the route between them.
 * The view zooms to the route (never tighter than a region about 3.4° across, never beyond Kenya),
 * and pins, labels and lines keep the same size whatever the zoom.
 */
const [KX, KY, KW, KH] = KENYA_VIEWBOX.split(" ").map(Number);
const [WX, WY, WW, WH] = WORLD_VIEWBOX.split(" ").map(Number);

/** World view: zoom to the route (at least ~28° across), keeping a landscape frame inside the world. */
function worldFrame(pts: [number, number][], full: boolean) {
  if (full || pts.length === 0) return { x: WX, y: WY, w: WW, h: WH };
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  let w = Math.max(56, (Math.max(...xs) - Math.min(...xs)) * 1.35 + 30);
  let h = Math.max(w * 0.78, (Math.max(...ys) - Math.min(...ys)) * 1.35 + 26);
  w = Math.max(w, h / 0.78);
  if (w >= WW) { w = WW; h = Math.min(WH, Math.max(h, WW * 0.394)); }
  if (h >= WH) h = WH;
  const x = Math.min(Math.max(cx - w / 2, WX), WX + WW - w);
  const y = Math.min(Math.max(cy - h / 2, WY), WY + WH - h);
  return { x, y, w, h };
}

function frame(pts: [number, number][], full: boolean) {
  if (full || pts.length === 0) return { x: KX, y: KY, w: KW, h: KH };
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  // Portrait-ish frame, padded so labels fit, at least 250 units wide (most of the country stays in view).
  let w = Math.max(250, (Math.max(...xs) - Math.min(...xs)) * 1.55 + 80);
  const h = Math.max(w * 1.08, (Math.max(...ys) - Math.min(...ys)) * 1.4 + 70);
  w = Math.max(w, h / 1.25);
  if (w >= KW || h >= KH) return { x: KX, y: KY, w: KW, h: KH };
  const x = Math.min(Math.max(cx - w / 2, KX), KX + KW - w);
  const y = Math.min(Math.max(cy - h / 2, KY), KY + KH - h);
  return { x, y, w, h };
}

/** Landmarks for orientation: [label, lat, lng, kind]. */
const CONTEXT: [string, number, number, "peak" | "water" | "land"][] = [
  ["Mt Kenya", -0.152, 37.308, "peak"],
  ["Mt Kilimanjaro", -3.07, 37.36, "peak"],
  ["Lake Victoria", -0.55, 34.25, "water"],
  ["Lake Turkana", 3.4, 36.05, "water"],
  ["Indian Ocean", -3.2, 41.2, "water"],
  ["TANZANIA", -3.6, 36.2, "land"],
  ["UGANDA", 1.6, 34.1, "land"],
  ["ETHIOPIA", 4.85, 38.6, "land"],
  ["SOMALIA", 2.2, 41.4, "land"],
  ["SOUTH SUDAN", 4.85, 34.6, "land"],
];

/** World landmarks. */
const WORLD_CONTEXT: [string, number, number, "peak" | "water" | "land"][] = [
  ["Indian Ocean", -18, 75, "water"],
  ["Atlantic Ocean", 10, -35, "water"],
  ["Pacific Ocean", 5, -140, "water"],
  ["Mediterranean", 35.5, 18, "water"],
  ["Lake Victoria", -1, 33, "water"],
  ["KENYA", 0.5, 37.9, "land"],
  ["Mt Kilimanjaro", -3.07, 37.36, "peak"],
];

/** A gentle curve between two points, bowing to one side, alternating per leg. */
const leg = (a: [number, number], b: [number, number], i: number) => {
  const mx = (a[0] + b[0]) / 2; const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0]; const dy = b[1] - a[1];
  const k = (i % 2 ? -1 : 1) * 0.18;
  return `Q${(mx - dy * k).toFixed(1)} ${(my + dx * k).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
};

/** `onPick` (in the editors) makes the map clickable: it reports the latitude and longitude that were tapped. */
export function KenyaRouteMap({ stops, path, full, className, onPick, map = "kenya" }: { stops: RouteStop[]; path: number[]; full?: boolean; className?: string; onPick?: (lat: number, lng: number) => void; map?: MapKind }) {
  const world = map === "world";
  const proj = world ? projectWorld : project;
  const pts = stops.map((s) => proj(s.lat, s.lng));
  const f = world ? worldFrame(pts, !!full) : frame(pts, !!full);
  const u = f.w / 300; // one "screen unit" at the map's usual size
  const route = path.length > 1 ? path.map((i, n) => (n === 0 ? `M${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}` : leg(pts[path[n - 1]], pts[i], n))).join(" ") : "";
  // Labels go right of the pin unless another pin sits close on that side.
  const side = pts.map((p, i) => (pts.some((q, j) => j !== i && q[0] > p[0] && q[0] - p[0] < 70 * u && Math.abs(q[1] - p[1]) < 16 * u) || p[0] > f.x + f.w - 70 * u ? -1 : 1));
  const id = `km${map[0]}${stops.map((s) => s.name).join("").length}${pts.length}`;
  const shapes = world ? WORLD_COUNTRIES : KENYA_COUNTIES;
  return (
    <svg
      className={`kmap ${onPick ? "km-picking" : ""} ${className ?? ""}`}
      onClick={onPick ? (e) => {
        const svg = e.currentTarget;
        const m = svg.getScreenCTM();
        if (!m) return;
        const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        if (world) onPick(Number((84 - pt.y / 2).toFixed(3)), Number((pt.x / 2 - 180).toFixed(3)));
        else onPick(Number((5.5 - pt.y / 50).toFixed(3)), Number((pt.x / 50 + 33.8).toFixed(3)));
      } : undefined}
      viewBox={`${f.x.toFixed(1)} ${f.y.toFixed(1)} ${f.w.toFixed(1)} ${f.h.toFixed(1)}`} role="img" aria-label={stops.length ? `Route map: ${stops.map((s) => s.name).join(", ")}` : world ? "World map" : "Map of Kenya"}>
      <defs>
        <clipPath id={`${id}c`}><rect x={f.x} y={f.y} width={f.w} height={f.h} rx={10 * u} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect x={f.x} y={f.y} width={f.w} height={f.h} className="km-sea" />
        {/* Kenya: every county drawn with a thick stroke underneath, so only the country's edge shows.
            World: countries with thin borders, Kenya picked out in the brand colour. */}
        {!world && <g className="km-edge" strokeWidth={5 * u}>{shapes.map((c) => <path key={c.name} d={c.d} />)}</g>}
        <g className="km-land" strokeWidth={(world ? 0.5 : 0.8) * u}>{shapes.map((c) => <path key={c.name} d={c.d} className={world && c.name === "Kenya" ? "km-home" : undefined} />)}</g>
        {!world && !full && pts.length > 0 && <text x={f.x + 12 * u} y={f.y + 22 * u} className="km-country" fontSize={11 * u} letterSpacing={4 * u}>KENYA</text>}
        {!world && full && <text x={KX + KW * 0.36} y={KY + KH * 0.42} className="km-country" fontSize={16 * u} letterSpacing={6 * u}>KENYA</text>}
        {(world ? WORLD_CONTEXT : CONTEXT).map(([label, lat, lng, kind]) => {
          const [x, y] = proj(lat, lng);
          if (x < f.x || x > f.x + f.w || y < f.y || y > f.y + f.h) return null;
          if (pts.some((p) => Math.abs(p[0] - x) < 45 * u && Math.abs(p[1] - y) < 18 * u)) return null;
          return (
            <g key={label} className={`km-ctx km-${kind}`}>
              {kind === "peak" && <path transform={`translate(${x} ${y}) scale(${u})`} d="M0 -6 6 4 -6 4Z" />}
              <text x={x} y={kind === "peak" ? y + 13 * u : y} fontSize={(kind === "land" ? 7.5 : 8) * u} textAnchor="middle" letterSpacing={kind === "land" ? 2 * u : 0}>{label}</text>
            </g>
          );
        })}
        {route && <>
          <path d={route} className="km-route-glow" strokeWidth={6 * u} />
          <path d={route} className="km-route" strokeWidth={2.2 * u} strokeDasharray={`${5 * u} ${4 * u}`} />
        </>}
        {pts.map((p, i) => {
          const s = side[i];
          const name = stops[i].name;
          const w = (name.length * 5.6 + 14) * u;
          return (
            <g key={name}>
              <rect x={s > 0 ? p[0] + 9 * u : p[0] - 9 * u - w} y={p[1] - 22 * u} width={w} height={15 * u} rx={7.5 * u} className="km-label-bg" />
              <text x={s > 0 ? p[0] + 16 * u : p[0] - 16 * u} y={p[1] - 11.2 * u} fontSize={9.5 * u} textAnchor={s > 0 ? "start" : "end"} className="km-label">{name}</text>
              {/* Map pin: tip on the place */}
              <path transform={`translate(${p[0]} ${p[1]}) scale(${u})`} d="M0 0C-2 -6 -9 -10 -9 -17a9 9 0 1 1 18 0c0 7 -7 11 -9 17Z" className={i === 0 ? "km-pin km-start" : i === pts.length - 1 && pts.length > 1 ? "km-pin km-end" : "km-pin"} />
              <text x={p[0]} y={p[1] - 14 * u} fontSize={9.5 * u} textAnchor="middle" className="km-pin-num">{i + 1}</text>
            </g>
          );
        })}
        {/* North arrow */}
        <g transform={`translate(${f.x + f.w - 20 * u} ${f.y + 24 * u}) scale(${u})`} className="km-north">
          <path d="M0 -12 5 4 0 1 -5 4Z" /><text y="16" fontSize="8" textAnchor="middle">N</text>
        </g>
      </g>
    </svg>
  );
}

/** "Day 1", "Days 2–3", "Days 1 & 4" */
export function dayLabel(days: number[]) {
  if (!days.length) return "";
  const d = [...days].sort((a, b) => a - b);
  if (d.length === 1) return `Day ${d[0]}`;
  const run = d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  return run ? `Days ${d[0]}–${d[d.length - 1]}` : `Days ${d.slice(0, -1).join(", ")} & ${d[d.length - 1]}`;
}
