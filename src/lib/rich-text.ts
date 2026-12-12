import sanitizeHtml from "sanitize-html";

/** The only markup the editor produces; everything else is stripped before saving and again before showing. */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "hr", "img", "code", "pre", "table", "thead", "tbody", "tr", "th", "td"],
  allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "title"], th: ["colspan", "rowspan"], td: ["colspan", "rowspan"], "*": ["style"] },
  // Only text alignment survives from inline styles
  allowedStyles: { "*": { "text-align": [/^(left|center|right|justify)$/] } },
  allowedSchemes: ["https", "http", "mailto", "tel"],
  allowedSchemesByTag: { img: ["https"] },
  transformTags: {
    a: (tag, attribs) => {
      const external = /^https?:\/\//.test(attribs.href ?? "") && !/tourcompanies|kenya\.hcode\.site/.test(attribs.href ?? "");
      return { tagName: "a", attribs: { href: attribs.href ?? "#", ...(external ? { target: "_blank", rel: "noopener nofollow" } : {}) } };
    },
  },
  exclusiveFilter: (frame) =>
    (frame.tag === "img" && !/^https:\/\//.test(frame.attribs.src ?? "")) || (frame.tag === "p" && !frame.text.trim() && !frame.mediaChildren.length),
};

const isHtml = (s: string) => /<\/?(p|h[1-6]|ul|ol|li|strong|em|a|br|blockquote|img|table)\b/i.test(s);

/** Clean editor HTML for storage. Plain text (older listings) is turned into paragraphs. Empty result → null. */
export function cleanRich(input: string | null | undefined, maxChars = 60000): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  const html = isHtml(raw) ? raw : plainToHtml(raw);
  const out = sanitizeHtml(html, OPTIONS).trim();
  if (!toPlain(out)) return null;
  return out.slice(0, maxChars);
}

/** Safe HTML to render: works for editor HTML and for plain text from imports. */
export function richHtml(input: string | null | undefined): string {
  const raw = (input ?? "").trim();
  if (!raw) return "";
  return sanitizeHtml(isHtml(raw) ? raw : plainToHtml(raw), OPTIONS);
}

/** Hosts the image optimizer may fetch from (keep in step with images.remotePatterns in next.config.ts). */
function optimizable(src: string) {
  try {
    const u = new URL(src);
    const own = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : "";
    return (u.hostname === own && u.pathname.startsWith("/storage/v1/object/public/")) || ["images.unsplash.com", "upload.wikimedia.org", "lh3.googleusercontent.com"].includes(u.hostname);
  } catch {
    return false;
  }
}

/**
 * Article images: sends them through the image optimizer so readers get small AVIF/WebP copies sized to their
 * screen, loaded lazily. Runs on already-sanitised HTML only.
 */
export function optimizeImages(safeHtml: string): string {
  return safeHtml.replace(/<img\b([^>]*?)\ssrc="(https:\/\/[^"]+)"([^>]*)>/g, (tag, before: string, rawSrc: string, after: string) => {
    const src = rawSrc.replace(/&amp;/g, "&");
    if (!optimizable(src)) return tag.replace("<img", '<img loading="lazy" decoding="async"');
    const at = (w: number) => `/_next/image?url=${encodeURIComponent(src)}&amp;w=${w}&amp;q=75`;
    const srcset = [640, 1080, 1600].map((w) => `${at(w)} ${w}w`).join(", ");
    return `<img${before} src="${at(1080)}" srcset="${srcset}" sizes="(max-width: 820px) 100vw, 780px" loading="lazy" decoding="async"${after}>`;
  });
}

/** Plain text for meta descriptions, cards and JSON-LD. */
export function toPlain(input: string | null | undefined, max?: number): string {
  const text = sanitizeHtml((input ?? "").replace(/<\/(p|h[2-4]|li|blockquote)>/gi, " "), { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ").trim();
  if (!max || text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return (text[max - 1] === " " ? cut : cut.replace(/\s+\S*$/, "")).trimEnd() + "…";
}

export const readingMinutes = (html: string | null | undefined) => Math.max(1, Math.round(toPlain(html).split(" ").length / 200));

function plainToHtml(text: string) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
}

/** Questions and answers from content written as "Question?" headings followed by answer paragraphs (FAQ schema). */
export function faqFromHtml(input: string | null | undefined): { q: string; a: string }[] {
  const html = richHtml(input);
  const parts = html.split(/<h[2-4][^>]*>/i).slice(1);
  return parts
    .map((part) => {
      const [head, ...rest] = part.split(/<\/h[2-4]>/i);
      const q = toPlain(head, 300).trim();
      const a = toPlain(rest.join(" "), 1200).trim();
      return { q, a };
    })
    .filter((x) => x.q.endsWith("?") && x.a.length > 0);
}

/**
 * Gives every content image a description: images saved without alt text get the nearest heading above them,
 * or the page title ("Maasai Mara safari guide: Getting there"). Alt text that was written by hand is kept.
 */
export function fillImageAlts(html: string, fallback: string) {
  let heading = "";
  let n = 0;
  return html.replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>|<img\b([^>]*)>/gi, (m, head: string | undefined, attrs: string | undefined) => {
    if (head !== undefined) {
      heading = head.replace(/<[^>]+>/g, "").trim();
      return m;
    }
    const a = attrs ?? "";
    if (/\balt="[^"]*\S[^"]*"/i.test(a)) return m;
    n++;
    const text = (heading && heading !== fallback ? `${fallback}: ${heading}` : n > 1 ? `${fallback}, photo ${n}` : fallback).replace(/"/g, "&quot;");
    return `<img${a.replace(/\balt="[^"]*"/i, "")} alt="${text}">`.replace(/\s+>/, ">").replace(/\/\s*alt=/, " alt=");
  });
}
