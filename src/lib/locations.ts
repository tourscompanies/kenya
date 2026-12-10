import type { Location } from "./types";

/** Locations grouped by county for selects: towns and destinations first, then sub-counties. */
export function locationGroups(locations: Location[]) {
  const by = new Map<string, Location[]>();
  for (const l of locations) {
    const k = l.county ?? "Other";
    by.set(k, [...(by.get(k) ?? []), l]);
  }
  const rank = { town: 0, destination: 1, sub_county: 2 } as const;
  return [...by.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([county, ls]) => ({
      label: `${county} County`,
      options: ls
        .sort((a, b) => rank[a.kind] - rank[b.kind] || a.name.localeCompare(b.name))
        .map((l) => ({ id: l.id, slug: l.slug, label: l.kind === "sub_county" ? `${l.name} (sub-county)` : l.name })),
    }));
}
