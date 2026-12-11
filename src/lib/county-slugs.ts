/** Kenya's 47 counties (fixed by the constitution). Used to route /hotels/{county}, /car-hire/{county}, /packages/{county}. */
export const COUNTY_SLUGS = new Set([
  "baringo", "bomet", "bungoma", "busia", "elgeyo-marakwet", "embu", "garissa", "homa-bay", "isiolo", "kajiado", "kakamega", "kericho",
  "kiambu", "kilifi", "kirinyaga", "kisii", "kisumu", "kitui", "kwale", "laikipia", "lamu", "machakos", "makueni", "mandera", "marsabit",
  "meru", "migori", "mombasa", "muranga", "nairobi", "nakuru", "nandi", "narok", "nyamira", "nyandarua", "nyeri", "samburu", "siaya",
  "taita-taveta", "tana-river", "tharaka-nithi", "trans-nzoia", "turkana", "uasin-gishu", "vihiga", "wajir", "west-pokot",
]);

export const LIST_BASES = ["/hotels", "/car-hire", "/packages"] as const;
export type ListBase = (typeof LIST_BASES)[number];

/** Clean listing URL: /hotels/kisumu?page=2 instead of /hotels?county=kisumu&page=2. */
export function listHref(base: ListBase, params: Record<string, string | undefined | null> = {}) {
  const { county, ...rest } = params;
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(rest)) if (v) p.set(k, v);
  const path = county && COUNTY_SLUGS.has(county) ? `${base}/${county}` : base;
  return `${path}${p.size ? `?${p}` : ""}`;
}
