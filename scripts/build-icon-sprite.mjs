// Builds public/icons.svg: one <symbol> per icon exported from src/lib/icons.tsx.
// Pages then draw an icon with <use href="/icons.svg#Name"> (about 100 bytes) instead of repeating its SVG markup,
// and the sprite file is downloaded once and cached by the browser.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const icons = require("@untitledui/icons");
// Untitled UI has no travel-specific icons (bed, tent, binoculars…). Map entries written "hi:Name" come from Hugeicons.
const huge = require("@hugeicons/core-free-icons");
const { HugeiconsIcon } = require("@hugeicons/react");

const map = JSON.parse(readFileSync(new URL("../src/lib/icon-map.json", import.meta.url), "utf8"));

const pairs = Object.entries(map);
let symbols = "";
for (const [name, source] of pairs) {
  let el;
  if (source.startsWith("hi:")) {
    const icon = huge[source.slice(3)];
    if (!icon) throw new Error(`Hugeicons has no ${source.slice(3)} (for ${name})`);
    el = React.createElement(HugeiconsIcon, { icon, size: 24, color: "currentColor", strokeWidth: 2 });
  } else {
    const C = icons[source];
    if (!C) throw new Error(`Untitled UI has no ${source} (for ${name})`);
    el = React.createElement(C);
  }
  const inner = renderToStaticMarkup(el).replace(/^<svg[^>]*>|<\/svg>$/g, "");
  symbols += `<symbol id="${name}" viewBox="0 0 24 24">${inner}</symbol>`;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>\n`;
const version = createHash("sha1").update(svg).digest("hex").slice(0, 10);
writeFileSync(new URL("../public/icons.svg", import.meta.url), svg);
writeFileSync(new URL("../src/lib/icon-sprite.ts", import.meta.url), `// Written by scripts/build-icon-sprite.mjs. Do not edit.\nexport const ICON_SPRITE = "/icons.svg?v=${version}";\n`);
console.log(`icons.svg: ${pairs.length} icons, ${Math.round(svg.length / 1024)} KB, v=${version}`);
