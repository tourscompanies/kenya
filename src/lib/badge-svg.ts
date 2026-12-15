/*
 * Website badges for companies listed on Tour Companies in Kenya: 6 designs × 4 colour themes.
 * Each badge is a self-contained SVG (system fonts only, so it renders the same inside an <img> anywhere),
 * served from /badges/{design}-{theme}.svg (src/app/badges/[file]/route.ts) and built once at deploy.
 */

export const BADGE_DESIGNS = [
  { id: "featured", name: "Featured on", text: "For featured partners and any listed company.", w: 260, h: 64 },
  { id: "listed", name: "Listed on", text: "Show visitors you’re listed in the directory.", w: 260, h: 64 },
  { id: "reviews", name: "Read our reviews", text: "Point visitors to your reviews and ratings.", w: 260, h: 64 },
  { id: "top100", name: "Top 100", text: "For companies ranked in the Top 100.", w: 260, h: 64 },
  { id: "compact", name: "Compact", text: "A slim one-line badge for footers.", w: 232, h: 40 },
  { id: "seal", name: "Round seal", text: "A round seal for sidebars and about pages.", w: 132, h: 132 },
] as const;

export const BADGE_THEMES = [
  { id: "white", name: "White", hint: "White and very light pages", preview: "#ffffff" },
  { id: "light", name: "Cream", hint: "Light and coloured pages", preview: "#f6f5ee" },
  { id: "dark", name: "Dark", hint: "Dark pages and photo headers", preview: "#0f1f1c" },
  { id: "brand", name: "Teal", hint: "Pages that need a pop of colour", preview: "#ffffff" },
] as const;

export type BadgeDesign = (typeof BADGE_DESIGNS)[number]["id"];
export type BadgeTheme = (typeof BADGE_THEMES)[number]["id"];

type P = { bg: string; bg2: string; border: string; title: string; kicker: string; sub: string; mark: string; markIcon: string; sun: string; star: string };
const PALETTES: Record<BadgeTheme, P> = {
  white: { bg: "#ffffff", bg2: "#ffffff", border: "#d9e6e2", title: "#0b3f38", kicker: "#0b7b6c", sub: "#56645f", mark: "#0d9482", markIcon: "#ffffff", sun: "#ef4300", star: "#ef4300" },
  light: { bg: "#f8f6ee", bg2: "#efeadb", border: "#e2dcc8", title: "#0b3f38", kicker: "#b33300", sub: "#5c6560", mark: "#0b7b6c", markIcon: "#ffffff", sun: "#ff9c6c", star: "#d23b00" },
  dark: { bg: "#13241f", bg2: "#0b1714", border: "#2a4a42", title: "#ffffff", kicker: "#6fd8c6", sub: "#a9c1bb", mark: "#0d9482", markIcon: "#ffffff", sun: "#ff7a45", star: "#ffb08a" },
  brand: { bg: "#0f9e8a", bg2: "#0a6f62", border: "#08594f", title: "#ffffff", kicker: "#d4f5ee", sub: "#e3f7f3", mark: "#ffffff", markIcon: "#0b7b6c", sun: "#ef4300", star: "#ffd2bd" },
};

const FONT = `font-family="'Segoe UI',-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif"`;
const NAME = "Tour Companies in Kenya";

/** Acacia tree with a setting sun, drawn in a 24×24 box. */
const acacia = (c: P) =>
  `<circle cx="16.5" cy="8" r="3.6" fill="${c.sun}"/>` +
  `<path d="M2.6 10.6c2.3-2.6 6-3.6 9.4-3.3 3.4-.3 7.1.7 9.4 3.3-2.6 1.1-6.2 1.4-9.4 1.2-3.2.2-6.8-.1-9.4-1.2Z" fill="${c.markIcon}"/>` +
  `<path d="M12 11.5v8M12 13.2l-3.4-1.9M12 13.6l3.2-2" stroke="${c.markIcon}" stroke-width="1.6" stroke-linecap="round" fill="none"/>` +
  `<path d="M4.5 19.8h15" stroke="${c.markIcon}" stroke-width="1.6" stroke-linecap="round"/>`;
const check = (c: P) => `<path d="m6.5 12.4 3.6 3.6L17.6 8.4" stroke="${c.markIcon}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const trophy = (c: P) =>
  `<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0V4Z" fill="${c.markIcon}"/><path d="M7.5 6H4.8a2.6 2.6 0 0 0 2.9 3.3M16.5 6h2.7a2.6 2.6 0 0 1-2.9 3.3" stroke="${c.markIcon}" stroke-width="1.5" fill="none"/>` +
  `<path d="M12 13.5v3.2M8.5 19.5h7l-.8-2.8H9.3Z" fill="${c.markIcon}" stroke="${c.markIcon}" stroke-width="1.3" stroke-linejoin="round"/>`;
const starPath = "M12 2.8l2.75 5.6 6.15.9-4.45 4.33 1.05 6.12L12 16.85 6.5 19.75l1.05-6.12L3.1 9.3l6.15-.9Z";

function frame(w: number, h: number, c: P, inner: string, title: string, r = 14) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">` +
    `<title>${title}</title>` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient></defs>` +
    `<rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="${r}" fill="url(#g)" stroke="${c.border}" stroke-width="1.5"/>` +
    inner + `</svg>`;
}

/** A 64px-tall badge: round mark on the left, small kicker, then the site name over two lines. */
function wide(c: P, kicker: string, icon: string, title: string, extra = "") {
  return frame(260, 64, c,
    `<circle cx="33" cy="32" r="21" fill="${c.mark}"/>` +
    `<g transform="translate(21 20)">${icon}</g>` +
    `<text x="64" y="23.5" ${FONT} font-size="10" font-weight="700" letter-spacing="1.5" fill="${c.kicker}">${kicker}</text>` +
    `<text x="64" y="42" ${FONT} font-size="17" font-weight="800" fill="${c.title}">Tour Companies</text>` +
    `<text x="64" y="56" ${FONT} font-size="11.5" font-weight="600" fill="${c.sub}">in Kenya</text>` + extra,
    title);
}

export function badgeSvg(design: BadgeDesign, theme: BadgeTheme): string {
  const c = PALETTES[theme];
  switch (design) {
    case "featured":
      return wide(c, "FEATURED ON", acacia(c), `Featured on ${NAME}`);
    case "listed":
      return wide(c, "LISTED ON", check(c), `Listed on ${NAME}`);
    case "top100": {
      const gold = theme === "brand" ? { ...c, mark: "#ffc83d", markIcon: "#6b4500" } : { ...c, mark: "#f5b301", markIcon: "#ffffff" };
      return wide(gold, "TOP 100 COMPANY", trophy(gold), `Top 100 on ${NAME}`,
        `<rect x="198" y="12" width="48" height="18" rx="9" fill="${theme === "dark" ? "#f5b301" : c.mark}" opacity="${theme === "brand" ? 0.25 : 1}"/>` +
        `<text x="222" y="25" ${FONT} font-size="10" font-weight="800" text-anchor="middle" fill="${theme === "dark" ? "#3a2700" : "#ffffff"}">${new Date().getFullYear()}</text>`);
    }
    case "reviews": {
      const stars = [0, 1, 2, 3, 4].map((i) => `<path transform="translate(${118 + i * 12} 46.6) scale(.46)" d="${starPath}" fill="${c.star}"/>`).join("");
      return wide(c, "READ OUR REVIEWS ON", `<path transform="translate(0 .5)" d="${starPath}" fill="${c.markIcon}"/>`, `Read our reviews on ${NAME}`, stars);
    }
    case "compact":
      return frame(232, 40, c,
        `<circle cx="20" cy="20" r="13" fill="${c.mark}"/>` +
        `<g transform="translate(12.2 12.2) scale(.65)">${acacia(c)}</g>` +
        `<text x="40" y="17" ${FONT} font-size="8.5" font-weight="700" letter-spacing="1.2" fill="${c.kicker}">FEATURED ON</text>` +
        `<text x="40" y="31" ${FONT} font-size="12.5" font-weight="800" fill="${c.title}">${NAME}</text>`,
        `Featured on ${NAME}`, 20);
    case "seal": {
      // Top arc reads left to right over the top; the bottom arc runs the other way so its text stays upright.
      const arcs = `<path id="top" d="M19 66a47 47 0 0 1 94 0" fill="none"/><path id="bot" d="M11.5 66a54.5 54.5 0 0 0 109 0" fill="none"/>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="132" height="132" viewBox="0 0 132 132" role="img" aria-label="Featured on ${NAME}"><title>Featured on ${NAME}</title>` +
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient>${arcs}</defs>` +
        `<circle cx="66" cy="66" r="64.5" fill="url(#g)" stroke="${c.border}" stroke-width="1.5"/>` +
        `<circle cx="66" cy="66" r="42.5" fill="none" stroke="${c.kicker}" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>` +
        `<text ${FONT} font-size="10.5" font-weight="800" letter-spacing="2.4" fill="${c.kicker}" text-anchor="middle"><textPath href="#top" startOffset="50%">FEATURED ON</textPath></text>` +
        `<text ${FONT} font-size="8.6" font-weight="800" letter-spacing="1.1" fill="${c.title}" text-anchor="middle"><textPath href="#bot" startOffset="50%">TOUR COMPANIES IN KENYA</textPath></text>` +
        `<path transform="translate(13 61) scale(.42)" d="${starPath}" fill="${c.star}"/><path transform="translate(108.9 61) scale(.42)" d="${starPath}" fill="${c.star}"/>` +
        `<circle cx="66" cy="66" r="34" fill="${c.mark}"/>` +
        `<g transform="translate(49.8 45) scale(1.35)">${acacia(c)}</g>` +
        `<text x="66" y="91" ${FONT} font-size="8" font-weight="800" letter-spacing="1.6" text-anchor="middle" fill="${c.markIcon}">KENYA</text>` +
        `</svg>`;
    }
  }
}

export const badgeFile = (d: BadgeDesign, t: BadgeTheme) => `${d}-${t}.svg`;
export const badgeSize = (d: BadgeDesign) => BADGE_DESIGNS.find((x) => x.id === d)!;
