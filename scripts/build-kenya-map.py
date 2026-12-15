import json, sys
d = json.load(open(sys.argv[1]))
K = 50.0; LON0 = 33.8; LAT0 = 5.5
def proj(lon, lat): return ((lon - LON0) * K, (LAT0 - lat) * K)
def dp(pts, tol):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1; L = (dx*dx + dy*dy) ** 0.5 or 1e-9
    md, mi = 0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        dd = abs(dy*x - dx*y + x2*y1 - y2*x1) / L if L > 1e-9 else ((x-x1)**2+(y-y1)**2)**.5
        if dd > md: md, mi = dd, i
    if md > tol: return dp(pts[:mi+1], tol)[:-1] + dp(pts[mi:], tol)
    return [pts[0], pts[-1]]
out = []; minx=miny=1e9; maxx=maxy=-1e9
for f in d["features"]:
    g = f["geometry"]; polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
    parts = []
    for poly in polys:
        ring = [proj(*p[:2]) for p in poly[0]]
        s = dp(ring, 0.6)
        if len(s) < 4: continue
        for x, y in s: minx, miny, maxx, maxy = min(minx, x), min(miny, y), max(maxx, x), max(maxy, y)
        parts.append("M" + "L".join(f"{x:.1f} {y:.1f}".replace(".0 ", " ").replace(".0", "", 0) for x, y in s[:-1]) + "Z")
    out.append({"name": f["properties"]["name"], "d": "".join(parts)})
size = sum(len(o["d"]) for o in out)
print(f"// bounds {minx:.1f},{miny:.1f} {maxx:.1f},{maxy:.1f}  bytes {size}", file=sys.stderr)
json.dump({"counties": out, "bounds": [minx, miny, maxx, maxy]}, open(sys.argv[2], "w"))
