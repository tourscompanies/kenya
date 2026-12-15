import json, sys
d = json.load(open(sys.argv[1])); tol = float(sys.argv[3])
K = 2.0; LON0 = -180; LAT0 = 84
def proj(lon, lat): return ((lon - LON0) * K, (LAT0 - lat) * K)
def dp(pts, tol):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1; L = (dx*dx + dy*dy) ** 0.5
    md, mi = 0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        dd = abs(dy*x - dx*y + x2*y1 - y2*x1) / L if L > 1e-9 else ((x-x1)**2+(y-y1)**2)**.5
        if dd > md: md, mi = dd, i
    if md > tol: return dp(pts[:mi+1], tol)[:-1] + dp(pts[mi:], tol)
    return [pts[0], pts[-1]]
out = []
def fmt(v): 
    s = f"{v:.1f}"; return s[:-2] if s.endswith(".0") else s
for f in d["features"]:
    g = f["geometry"]; polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
    parts = []
    for poly in polys:
        ring = [proj(*p[:2]) for p in poly[0] if p[1] > -60]
        if len(ring) < 4: continue
        s = dp(ring, tol)
        # drop tiny islands
        xs=[p[0] for p in s]; ys=[p[1] for p in s]
        if (max(xs)-min(xs))*(max(ys)-min(ys)) < tol*tol*6: continue
        if len(s) < 4: continue
        parts.append("M" + "L".join(f"{fmt(x)} {fmt(y)}" for x, y in s[:-1]) + "Z")
    if parts:
        pr = f["properties"]
        out.append({"name": pr.get("name") or pr.get("admin"), "iso": pr.get("iso_a2") or pr.get("adm0_a3"), "d": "".join(parts)})
print(sys.argv[3], len(out), sum(len(o["d"]) for o in out), file=sys.stderr)
json.dump(out, open(sys.argv[2], "w"))
