/**
 * Automatic contextual internal links for articles, pages and listing descriptions (ported from the Magies site).
 * Rules follow Google's link guidance and common safe practice:
 * - link words that are already in the sentence (never insert keywords), descriptive and short;
 * - first match only, and each target page at most once per page;
 * - at most one automatic link per paragraph, list item or table cell, so links are spaced out with context;
 * - a word-count cap (about one link per 150 words) plus a hard cap per page type;
 * - never link a page to itself, never inside headings, existing links, table headers or code;
 * - only link to live pages, with no ambiguous single words.
 */
export type LinkTarget = { href: string; phrases: string[]; caseSensitive?: boolean };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "Safari Operators" → ["safari operators", "safari operator"]. A single word is only used in a long plural form. */
function variants(name: string) {
  const n = name.toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ").trim();
  const out = new Set([n]);
  if (/s$/.test(n) && !/ss$/.test(n)) out.add(n.replace(/s$/, ""));
  else out.add(n + "s");
  return [...out].filter((v) => (v.includes(" ") ? v.length >= 6 : v.length >= 7 && /s$/.test(v)));
}

/** Extra wording travellers use for each directory category. */
const CATEGORY_PHRASES: Record<string, string[]> = {
  "safari-operators": ["safari companies", "safari company", "safari operators", "safari operator"],
  "travel-agencies": ["travel agencies", "travel agency", "travel agents"],
  "holiday-specialists": ["holiday specialists"],
  "car-hire-transfers": ["car hire", "airport transfers"],
  "adventure-tours": ["adventure tours"],
  "corporate-travel": ["corporate travel"],
  "hotels-lodges": ["hotels and lodges", "safari lodges"],
  "air-charter": ["air charter", "charter flights"],
  "tour-guides": ["tour guides", "safari guides"],
  "conference-events": ["conference venues", "conferences and events"],
};

/** Directory hubs. */
const HUBS: LinkTarget[] = [
  { href: "/companies", phrases: ["tour companies", "tour operators"] },
  { href: "/packages", phrases: ["safari packages", "travel packages", "holiday packages"] },
  { href: "/hotels", phrases: ["hotels in Kenya", "accommodation in Kenya"] },
  { href: "/top-100-companies", phrases: ["Top 100"], caseSensitive: true },
  { href: "/experts", phrases: ["travel experts"] },
  { href: "/list-your-business", phrases: ["list your business", "listing your business"] },
];

/** Build link targets. Categories (hubs) come first, then directory hubs, then guides, then counties. */
export function linkTargets({ categories = [], posts = [], counties = [] }: {
  categories?: { slug: string; name: string }[];
  posts?: { slug: string; title: string; tags?: string[] | null }[];
  counties?: { slug: string; name: string; companies?: number }[];
}): LinkTarget[] {
  const targets: LinkTarget[] = [];
  for (const c of categories) {
    if (!c?.slug) continue;
    const phrases = [...new Set([...(CATEGORY_PHRASES[c.slug] ?? []), ...variants(c.name)])];
    if (phrases.length) targets.push({ href: `/${c.slug}-in-kenya`, phrases });
  }
  targets.push(...HUBS);
  for (const p of posts) {
    // A guide is linked from its main keyword or its title, and only when that is a real multi-word phrase
    const phrases = [p.tags?.[0], p.title.replace(/:.*$/, "")].filter((s): s is string => !!s && s.trim().split(/\s+/).length >= 3 && s.length >= 14);
    if (phrases.length) targets.push({ href: `/blog/${p.slug}`, phrases: [...new Set(phrases.map((s) => s.trim()))] });
  }
  for (const c of counties) {
    if (!c?.slug || !c.name || c.name.length < 4 || (c.companies ?? 1) < 1) continue;
    // Proper nouns: case-sensitive, so "Nakuru" links but a lower-case word never does
    targets.push({ href: `/counties/${c.slug}`, phrases: [`${c.name} County`, c.name], caseSensitive: true });
  }
  return targets;
}

/** Hide entities so offsets stay put and "&amp;" is never split or matched. */
const ENTITY = /&(?:[a-z]+|#\d+|#x[0-9a-f]+);/gi;

function linkText(text: string, target: LinkTarget, avoid: string[]) {
  let masked = text.replace(ENTITY, (m) => "\u0000".repeat(m.length));
  for (const a of [...ALWAYS_AVOID, ...avoid]) if (a) masked = masked.replace(new RegExp(esc(a), "gi"), (m) => "\u0000".repeat(m.length));
  let best: { index: number; length: number } | null = null;
  for (const phrase of [...target.phrases].sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`(^|[^\\p{L}\\p{N}-])(${esc(phrase)})(?=$|[^\\p{L}\\p{N}-])`, target.caseSensitive ? "u" : "iu");
    const m = re.exec(masked);
    if (m && (!best || m.index + m[1].length < best.index)) best = { index: m.index + m[1].length, length: m[2].length };
  }
  if (!best) return null;
  const anchor = text.slice(best.index, best.index + best.length);
  return `${text.slice(0, best.index)}<a href="${target.href}">${anchor}</a>${text.slice(best.index + best.length)}`;
}

const BLOCK = new Set(["p", "li", "td"]);
const SKIP = new Set(["a", "h1", "h2", "h3", "h4", "h5", "h6", "th", "code", "pre", "button", "figcaption"]);
/** Our own name is never an anchor ("Tour Companies in Kenya" must not become a link to /companies). */
const ALWAYS_AVOID = ["Tour Companies in Kenya", "Tour Companies Kenya"];
const norm = (h: string) => h.replace(/[?#].*$/, "").replace(/\/$/, "") || "/";

/**
 * Add automatic links to sanitised HTML. options: max (hard cap), exclude (hrefs never linked: the page itself,
 * its own category…), avoid (text never used as an anchor, such as the page's own name).
 */
export function autoLinkHtml(html: string, targets: LinkTarget[], { max = 6, exclude = [], avoid = [] }: { max?: number; exclude?: string[]; avoid?: string[] } = {}) {
  if (!html || !targets.length) return html;
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  let budget = Math.min(max, Math.max(1, Math.floor(words / 150) + 1));
  const skip = new Set(exclude.map(norm));
  // A target already linked by hand in the body counts as used
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"/gi)) skip.add(norm(m[1]));
  const pool = targets.filter((t) => !skip.has(norm(t.href)));
  if (!pool.length) return html;

  const parts = html.split(/(<[^>]+>)/);
  let skipDepth = 0;
  let inBlock = 0;
  let blockLinked = false;
  for (let i = 0; i < parts.length && budget > 0; i++) {
    const part = parts[i];
    if (!part) continue;
    if (part[0] === "<") {
      const m = /^<(\/?)([a-z0-9]+)/i.exec(part);
      if (!m) continue;
      const tag = m[2].toLowerCase();
      const closing = m[1] === "/";
      if (SKIP.has(tag)) {
        skipDepth = Math.max(0, skipDepth + (closing ? -1 : 1));
        // A link written by hand uses up its paragraph
        if (tag === "a" && !closing && /href="\//.test(part)) blockLinked = true;
      } else if (BLOCK.has(tag)) {
        inBlock = Math.max(0, inBlock + (closing ? -1 : 1));
        blockLinked = false;
      }
      continue;
    }
    if (skipDepth || !inBlock || blockLinked || !part.trim()) continue;
    for (const t of pool) {
      if (skip.has(norm(t.href))) continue;
      const out = linkText(part, t, avoid);
      if (out) {
        parts[i] = out;
        skip.add(norm(t.href));
        blockLinked = true;
        budget--;
        break;
      }
    }
  }
  return parts.join("");
}
