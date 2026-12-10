/**
 * Unsplash photos used when a listing has no photo of its own (Unsplash licence: free to use, credit appreciated).
 * Only used for display: structured data and Open Graph keep the listing's own photos. Owner dashboards still show "no photo" so owners upload their own.
 */
const u = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

const SETS = {
  savanna: ["1547471080-7cc2caa01a7e", "1519659528534-7fd733a832a0", "1523805009345-7448845a9e53", "1761429390622-0643e75ebb04", "1518709594023-6eab9bab7b23", "1535680671320-c566e5ecddf7", "1728042107033-76b13feac547", "1558907685-9f38cd850e1e"],
  kilimanjaro: ["1489392191049-fc10c97e64b6", "1535759554012-8cbbc491f0b7"],
  beach: ["1506953823976-52e1fdc0149a", "1706012955757-6c2048c32668", "1667935837291-1dc178866251", "1633161112703-70b4751e9a97", "1691161510065-298039a5b51b"],
  city: ["1611348524140-53c9a25263d6", "1669127300649-940337f1487e", "1634662101368-fa8021773862"],
  lake: ["1710136678658-a12caee832a7", "1609849007477-1063724e241d", "1706394212063-1017e86d5d4b", "1623745493572-ef78d94249f3"],
  mountain: ["1646159755791-54e741749028", "1604769959278-736639b9a2f5", "1571636240366-1606c4a13f55"],
  highlands: ["1651754164251-27e7017c8ede", "1609849007477-1063724e241d", "1604769959278-736639b9a2f5"],
  north: ["1721171260453-00a76bbda91a", "1520124442480-b5c60b0f80c2", "1646756120459-225be2fa89cf", "1601071733462-d0bbb6ee7a02"],
  lodge: ["1779216175784-a67b6da108bb", "1781039869379-5561fe260d26", "1766603636766-1f4662469448"],
  resort: ["1708119063168-4785d1359824", "1551882547-ff40c63fe5fa", "1766603636766-1f4662469448"],
  room: ["1618773928121-c32242e63f39", "1611892440504-42a792e24d32", "1782890790046-2aefb0b503cb"],
  safariVehicle: ["1709402606682-400133d92ab2", "1645777762255-42cf89268517", "1516426122078-c23e76319801", "1489493887464-892be6d1daae"],
  car: ["1554841649-de947c4b954a", "1709620435533-56483034bdd4", "1610064094665-57e727e29f8b", "1663136272496-4e8f9889f953"],
  plane: ["1683277681900-bec76bbb96b2"],
  lobby: ["1782890790046-2aefb0b503cb", "1621293954908-907159247fc8"],
  rail: ["1623519364070-effe59a1c4d7"],
} as const;
type SetName = keyof typeof SETS;

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
function pick(set: SetName, key: string, w?: number) {
  const list = SETS[set];
  return u(list[hash(key) % list.length], w);
}

const COUNTY_SET: Record<string, SetName> = {
  mombasa: "beach", kwale: "beach", kilifi: "beach", lamu: "beach", "tana-river": "beach",
  nairobi: "city",
  narok: "savanna", kajiado: "kilimanjaro", "taita-taveta": "savanna", makueni: "savanna", machakos: "savanna", kitui: "savanna",
  nakuru: "lake", baringo: "lake", kisumu: "lake", "homa-bay": "lake", siaya: "lake", migori: "lake", busia: "lake",
  nyeri: "mountain", meru: "mountain", kirinyaga: "mountain", embu: "mountain", laikipia: "mountain", "tharaka-nithi": "mountain", nyandarua: "mountain", "muranga": "highlands", kiambu: "highlands",
  turkana: "north", marsabit: "north", wajir: "north", mandera: "north", garissa: "north", isiolo: "north", samburu: "north", "west-pokot": "north",
  kakamega: "highlands", bungoma: "highlands", vihiga: "highlands", nandi: "highlands", kericho: "highlands", bomet: "highlands", kisii: "highlands", nyamira: "highlands",
  "trans-nzoia": "highlands", "uasin-gishu": "highlands", "elgeyo-marakwet": "highlands",
};

export const countyImage = (slug: string, w?: number) => pick(COUNTY_SET[slug] ?? "savanna", slug, w);

export function hotelImage(type: string | null | undefined, key: string, w?: number) {
  const t = (type ?? "").toLowerCase();
  return pick(t.includes("camp") || t.includes("lodge") ? "lodge" : t.includes("resort") || t.includes("villa") ? "resort" : "room", key, w);
}

const CATEGORY_SET: Record<string, SetName> = {
  "safari-operators": "safariVehicle", "adventure-tours": "mountain", "tour-guides": "savanna", "holiday-specialists": "beach",
  "car-hire-transfers": "car", "travel-agencies": "plane", "air-charter": "plane", "corporate-travel": "lobby", "conference-events": "lobby", "hotels-lodges": "lodge",
};
export const companyImage = (categorySlug: string | null | undefined, key: string, w?: number) => pick(CATEGORY_SET[categorySlug ?? ""] ?? "savanna", key, w);

export const vehicleImage = (key: string, w?: number) => pick("car", key, w);

export function packageImage(style: string | null | undefined, destination: string | null | undefined, key: string, w?: number) {
  const s = `${style ?? ""} ${destination ?? ""}`.toLowerCase();
  if (/beach|diani|watamu|malindi|lamu|mombasa|coast/.test(s)) return pick("beach", key, w);
  if (/mount|climb|hike|hiking/.test(s)) return pick("mountain", key, w);
  if (/lake|naivasha|nakuru|flamingo/.test(s)) return pick("lake", key, w);
  if (/amboseli|kilimanjaro/.test(s)) return pick("kilimanjaro", key, w);
  if (/city|nairobi/.test(s)) return pick("city", key, w);
  return pick("savanna", key, w);
}

