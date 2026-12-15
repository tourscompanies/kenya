/** The PDF itinerary designs a company can choose from (safe to import in the browser). */
export const TEMPLATES = [
  { id: "safari", name: "Safari Classic", text: "Full photo cover, warm cream pages and a timeline down the side." },
  { id: "minimal", name: "Modern Minimal", text: "Clean white pages, big day numbers and plenty of space." },
  { id: "journal", name: "Travel Journal", text: "Deep green cover, orange accents and a photo strip." },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];
export const isTemplate = (t: unknown): t is TemplateId => TEMPLATES.some((x) => x.id === t);
