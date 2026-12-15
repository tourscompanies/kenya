"use client";
import { useMemo, useState } from "react";
import { Check, Copy, Download, Image as ImageIcon, Link2 } from "@/lib/icons";
import { BADGE_DESIGNS, BADGE_THEMES, badgeFile, type BadgeDesign, type BadgeTheme } from "@/lib/badge-svg";
import { cn } from "@/lib/utils";

const SITE = "https://www.tourcompaniesinkenya.co.ke";
const ALT: Record<BadgeDesign, string> = {
  featured: "Featured on Tour Companies in Kenya", listed: "Listed on Tour Companies in Kenya", reviews: "Read our reviews on Tour Companies in Kenya",
  top100: "Top 100 on Tour Companies in Kenya", compact: "Featured on Tour Companies in Kenya", seal: "Featured on Tour Companies in Kenya",
};
type Tab = "html" | "markdown" | "url";
type Bg = "match" | "white" | "cream" | "dark" | "photo";
const BGS: { id: Bg; label: string }[] = [
  { id: "match", label: "Best match" }, { id: "white", label: "White" }, { id: "cream", label: "Cream" }, { id: "dark", label: "Dark" }, { id: "photo", label: "Photo" },
];
const BG_STYLE: Record<Exclude<Bg, "match">, string> = {
  white: "bg-white", cream: "bg-[#f6f5ee]", dark: "bg-[#0f1f1c]",
  photo: "bg-[linear-gradient(180deg,#1d3b33cc,#0b2420e6),url('/hero/hero-safari-640.webp')] bg-cover bg-center",
};
const MATCH: Record<BadgeTheme, Exclude<Bg, "match">> = { white: "cream", light: "white", dark: "dark", brand: "white" };

/** A listing on our site, or the home page. Only our own pages are accepted. */
function target(raw: string) {
  const v = raw.trim();
  if (!v) return `${SITE}/`;
  try {
    const u = new URL(v.startsWith("http") ? v : `${SITE}/${v.replace(/^\/+/, "")}`);
    if (u.hostname !== "www.tourcompaniesinkenya.co.ke" && u.hostname !== "tourcompaniesinkenya.co.ke") return `${SITE}/`;
    return `${SITE}${u.pathname}${u.search}`.replace(/[<>"']/g, "");
  } catch { return `${SITE}/`; }
}

export function BadgeGallery() {
  const [design, setDesign] = useState<BadgeDesign | "all">("all");
  const [theme, setTheme] = useState<BadgeTheme | "all">("all");
  const [bg, setBg] = useState<Bg>("match");
  const [link, setLink] = useState("");
  const href = useMemo(() => target(link), [link]);
  const items = BADGE_DESIGNS.filter((d) => design === "all" || d.id === design).flatMap((d) => BADGE_THEMES.filter((t) => theme === "all" || t.id === theme).map((t) => ({ d, t })));

  return (
    <div>
      {/* Controls */}
      <div className="space-y-4 rounded-[22px] bg-white p-4 ring-1 ring-sand-200 sm:p-5">
        <Chips label="Design" value={design} onChange={setDesign} options={[{ id: "all", label: "All designs" }, ...BADGE_DESIGNS.map((d) => ({ id: d.id, label: d.name }))]} />
        <Chips label="Colour" value={theme} onChange={setTheme} options={[{ id: "all", label: "All colours" }, ...BADGE_THEMES.map((t) => ({ id: t.id, label: t.name }))]} />
        <Chips label="Preview on" value={bg} onChange={setBg} options={BGS} />
        <label className="block">
          <span className="flex items-center gap-1.5 text-sm font-bold"><Link2 className="size-4 text-brand-600" /> Link the badge to your listing <span className="font-normal text-muted">(optional)</span></span>
          <input value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" placeholder="e.g. https://www.tourcompaniesinkenya.co.ke/companies/your-company"
            className="mt-1.5 h-12 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-[15px] outline-none focus:border-brand focus:shadow-[0_0_0_4px_#0d948222]" />
          <span className="mt-1 block text-xs text-muted">Visitors who click the badge land on {href === `${SITE}/` ? "our home page" : "your listing"}. Only pages on our site are used.</span>
        </label>
      </div>

      <p className="mt-5 text-sm text-muted" aria-live="polite">{items.length} {items.length === 1 ? "badge" : "badges"}</p>
      <ul className="mt-3 grid gap-4 md:grid-cols-2">
        {items.map(({ d, t }) => <BadgeCard key={`${d.id}-${t.id}`} design={d.id} theme={t.id} bg={bg === "match" ? MATCH[t.id] : bg} href={href} />)}
      </ul>
    </div>
  );
}

function Chips<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { id: T; label: string }[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 w-full text-sm font-bold sm:w-24">{label}</span>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={cn("h-10 rounded-full px-4 text-sm font-semibold ring-1 transition", value === o.id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink ring-sand-200 hover:ring-brand-300")}>{o.label}</button>
      ))}
    </div>
  );
}

function BadgeCard({ design, theme, bg, href }: { design: BadgeDesign; theme: BadgeTheme; bg: Exclude<Bg, "match">; href: string }) {
  const meta = BADGE_DESIGNS.find((x) => x.id === design)!;
  const tm = BADGE_THEMES.find((x) => x.id === theme)!;
  const file = badgeFile(design, theme);
  const src = `${SITE}/badges/${file}`;
  const alt = ALT[design];
  const [tab, setTab] = useState<Tab>("html");
  const [done, setDone] = useState<string | null>(null);
  const code = {
    html: `<a href="${href}" target="_blank" rel="sponsored noopener"><img src="${src}" alt="${alt}" width="${meta.w}" height="${meta.h}" style="border:0" /></a>`,
    markdown: `[![${alt}](${src})](${href})`,
    url: src,
  }[tab];

  const flash = (m: string) => { setDone(m); setTimeout(() => setDone(null), 2200); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); flash("Copied!"); }
    catch {
      // Older browsers: select the text so it can be copied by hand.
      const el = document.getElementById(`code-${file}`) as HTMLTextAreaElement | null;
      el?.focus(); el?.select();
      flash("Press Ctrl+C to copy");
    }
  };
  const png = async () => {
    try {
      const svg = await (await fetch(`/badges/${file}`)).text();
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      const img = new Image();
      await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(); img.src = url; });
      const k = 3;
      const c = document.createElement("canvas");
      c.width = meta.w * k; c.height = meta.h * k;
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) throw new Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = file.replace(".svg", ".png");
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      flash("PNG downloaded");
    } catch { flash("Couldn’t make the PNG"); }
  };

  return (
    <li className="overflow-hidden rounded-[22px] bg-white ring-1 ring-sand-200">
      <div className={cn("grid min-h-[170px] place-items-center p-6", BG_STYLE[bg])}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the exact image people will embed */}
        <img src={`/badges/${file}`} alt={alt} width={meta.w} height={meta.h} loading="lazy" className="max-w-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.12)]" />
      </div>
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-extrabold">{meta.name} <span className="font-semibold text-muted">· {tm.name}</span></h3>
          <span className="text-xs font-semibold text-muted">Best on {tm.hint.toLowerCase()}</span>
        </div>
        <p className="mt-0.5 text-sm text-muted">{meta.text}</p>
        <div role="tablist" aria-label="Code format" className="mt-3 inline-flex rounded-full bg-sand p-1">
          {(["html", "markdown", "url"] as Tab[]).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={cn("h-8 rounded-full px-3.5 text-xs font-bold transition", tab === t ? "bg-white text-brand-800 shadow-sm" : "text-muted hover:text-ink")}>{t === "html" ? "HTML" : t === "markdown" ? "Markdown" : "Image link"}</button>
          ))}
        </div>
        <textarea id={`code-${file}`} readOnly value={code} rows={tab === "html" ? 4 : 2} aria-label={`${meta.name} ${tm.name} badge code`} onFocus={(e) => e.currentTarget.select()}
          className="mt-2 w-full resize-none rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 font-mono text-[12.5px] leading-relaxed text-[#344054] outline-none focus:border-brand" />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" onClick={copy} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-bold text-white hover:bg-brand-800">
            {done === "Copied!" ? <Check className="size-4" /> : <Copy className="size-4" />} {done === "Copied!" ? "Copied!" : "Copy code"}
          </button>
          <a href={`/badges/${file}`} download={`tour-companies-in-kenya-${file}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-sand px-4 text-sm font-bold text-ink hover:bg-sand-200"><Download className="size-4" /> SVG</a>
          <button type="button" onClick={png} className="inline-flex h-11 items-center gap-2 rounded-full bg-sand px-4 text-sm font-bold text-ink hover:bg-sand-200"><ImageIcon className="size-4" /> PNG</button>
          <span role="status" className="text-sm font-semibold text-brand-700">{done && done !== "Copied!" ? done : ""}</span>
        </div>
      </div>
    </li>
  );
}
