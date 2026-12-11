import sanitizeHtml from "sanitize-html";

/** The only markup the editor produces; everything else is stripped before saving and again before showing. */
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "hr", "img", "code", "pre"],
  allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt", "title"] },
  allowedSchemes: ["https", "http", "mailto", "tel"],
  allowedSchemesByTag: { img: ["https"] },
  transformTags: {
    h1: "h2",
    a: (tag, attribs) => {
      const external = /^https?:\/\//.test(attribs.href ?? "") && !/tourcompanies|kenya\.hcode\.site/.test(attribs.href ?? "");
      return { tagName: "a", attribs: { href: attribs.href ?? "#", ...(external ? { target: "_blank", rel: "noopener nofollow" } : {}) } };
    },
  },
  exclusiveFilter: (frame) =>
    (frame.tag === "img" && !/^https:\/\//.test(frame.attribs.src ?? "")) || (frame.tag === "p" && !frame.text.trim() && !frame.mediaChildren.length),
};

const isHtml = (s: string) => /<\/?(p|h[1-6]|ul|ol|li|strong|em|a|br|blockquote|img)\b/i.test(s);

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
