"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import { Bold, Check, Code, ColumnsIcon, ImagePlus, Italic, Link2, List, ListOrdered, Redo2, RowsIcon, TableIcon, Trash2, Underline, Undo2, X } from "@/lib/icons";
import { cn } from "@/lib/utils";

/*
 * Product description editor, ported from the Magies admin (RichTextEditor.tsx):
 * the toolbar floats under the admin top bar while you scroll a long description (done in JS, because CSS
 * sticky breaks inside scrolling or overflow-hidden parents), and the toolbar keeps its place so text never jumps.
 * Saves HTML in a hidden input; older plain or Markdown-style descriptions are converted when loaded.
 */
type Pop = { kind: "link" | "image"; value: string; alt: string } | null;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>");
/** Plain text with "## heading", "- bullet" and "1. item" lines → HTML for the editor. */
export function textToHtml(text: string) {
  const t = text.trim();
  if (!t) return "";
  if (/<\/?(p|h[1-6]|ul|ol|li|strong|em|a|br|table|img)\b/i.test(t)) return t;
  return t.replace(/\r/g, "").split(/\n{2,}/).map((chunk) => {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return "";
    if (lines.every((l) => /^[-*•]\s+/.test(l))) return `<ul>${lines.map((l) => `<li><p>${inline(l.replace(/^[-*•]\s+/, ""))}</p></li>`).join("")}</ul>`;
    if (lines.every((l) => /^\d+[.)]\s+/.test(l))) return `<ol>${lines.map((l) => `<li><p>${inline(l.replace(/^\d+[.)]\s+/, ""))}</p></li>`).join("")}</ol>`;
    const out: string[] = [];
    let para: string[] = [];
    const flush = () => { if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`); para = []; };
    for (const l of lines) {
      const h = /^(#{1,3})\s+(.*)$/.exec(l);
      if (h) { flush(); const lv = Math.min(Math.max(h[1].length, 2), 3); out.push(`<h${lv}>${inline(h[2])}</h${lv}>`); }
      else if (/^[-*•]\s+/.test(l)) { flush(); out.push(`<ul><li><p>${inline(l.replace(/^[-*•]\s+/, ""))}</p></li></ul>`); }
      else para.push(l);
    }
    flush();
    return out.join("").replace(/<\/ul><ul>/g, "");
  }).join("");
}

export function ShopRichEditor({ name, value, label = "Description", placeholder = "Start typing…" }: { name: string; value: string | null | undefined; label?: string; placeholder?: string }) {
  const [html, setHtml] = useState(() => textToHtml(value ?? ""));
  const [pop, setPop] = useState<Pop>(null);
  const [showOutput, setShowOutput] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, autolink: true, defaultProtocol: "https", protocols: ["https", "http", "mailto", "tel"] } }),
      Image.configure({ inline: false, allowBase64: false }),
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({ placeholder }),
    ],
    content: html,
    editorProps: { attributes: { class: "rich-text shop-rte-content", "aria-label": label } },
    onUpdate: ({ editor }) => setHtml(editor.isEmpty ? "" : editor.getHTML()),
  });
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => e ? {
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), code: e.isActive("code"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), h4: e.isActive("heading", { level: 4 }),
      ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), link: e.isActive("link"), table: e.isActive("table"),
      undo: e.can().undo(), redo: e.can().redo(),
    } : null,
  });

  const slotRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // Float the toolbar under the admin top bar while the editor is on screen (same approach as Magies).
  useLayoutEffect(() => {
    const slot = slotRef.current, bar = barRef.current;
    const root = slot?.closest<HTMLElement>(".shop-rte");
    if (!slot || !bar || !root) return;
    let frame = 0;
    const header = () => document.querySelector<HTMLElement>("[data-admin-topbar]") ?? document.querySelector<HTMLElement>("header.sticky");
    const update = () => {
      frame = 0;
      const anchor = slot.getBoundingClientRect(), bounds = root.getBoundingClientRect();
      const top = Math.max(0, header()?.getBoundingClientRect().bottom ?? 0);
      const height = bar.getBoundingClientRect().height;
      const floating = anchor.top < top && bounds.bottom > top + height + 40 && anchor.width > 0;
      if (floating) {
        slot.style.minHeight = height + "px";
        Object.assign(bar.style, { position: "fixed", top: top + "px", left: anchor.left + "px", width: anchor.width + "px", zIndex: "15" });
        bar.dataset.floating = "true";
      } else {
        Object.assign(bar.style, { position: "relative", top: "auto", left: "auto", width: "auto", zIndex: "" });
        slot.style.minHeight = "";
        delete bar.dataset.floating;
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const ro = new ResizeObserver(schedule);
    ro.observe(root); ro.observe(slot); ro.observe(bar);
    const h = header(); if (h) ro.observe(h);
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    window.visualViewport?.addEventListener("resize", schedule);
    update();
    return () => { cancelAnimationFrame(frame); ro.disconnect(); window.removeEventListener("scroll", schedule, true); window.removeEventListener("resize", schedule); window.visualViewport?.removeEventListener("resize", schedule); };
  }, [editor]);

  const st = state ?? { bold: false, italic: false, underline: false, code: false, h2: false, h3: false, h4: false, ul: false, ol: false, link: false, table: false, undo: false, redo: false };
  const c = () => editor!.chain().focus();
  const b = (title: string, active: boolean, run: () => void, icon: React.ReactNode, disabled = false) => (
    <button type="button" title={title} aria-label={title} aria-pressed={active} disabled={disabled || !editor} onMouseDown={(e) => e.preventDefault()} onClick={run}
      className={cn("grid h-9 min-w-9 place-items-center rounded-lg px-1.5 text-sm font-extrabold text-[#3d4d47] transition hover:bg-[#e8f3ef] disabled:opacity-35", active && "bg-[#0d9482] text-white hover:bg-[#0b7f70]")}>{icon}</button>
  );
  const sep = <span className="mx-0.5 h-6 w-px bg-[#dfe5df]" aria-hidden="true" />;
  function applyPop() {
    if (!pop) return;
    const v = pop.value.trim();
    if (pop.kind === "link") {
      if (!v) c().extendMarkRange("link").unsetLink().run();
      else if (/^(https?:|mailto:|tel:|\/)/i.test(v)) c().extendMarkRange("link").setLink({ href: v }).run();
    } else if (/^(https:\/\/|\/gear\/)/i.test(v)) c().setImage({ src: v, alt: pop.alt.trim() || undefined }).run();
    setPop(null);
  }
  const words = (editor?.getText() ?? "").trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="shop-rte overflow-clip rounded-xl border border-[#dfe5df] bg-white focus-within:border-[#0d9482] focus-within:ring-4 focus-within:ring-[#0d9482]/10">
      <input type="hidden" name={name} value={html} />
      <div ref={slotRef}>
        <div ref={barRef} className="border-b border-[#e7ece5] bg-[#fafbf9] data-[floating=true]:rounded-b-xl data-[floating=true]:border data-[floating=true]:shadow-[0_8px_20px_-10px_#0b2a1c40]">
          <div className="flex flex-wrap items-center gap-0.5 p-1.5" role="toolbar" aria-label={`${label} formatting`}>
            {b("Bold", st.bold, () => c().toggleBold().run(), <Bold className="size-4" />)}
            {b("Italic", st.italic, () => c().toggleItalic().run(), <Italic className="size-4" />)}
            {b("Underline", st.underline, () => c().toggleUnderline().run(), <Underline className="size-4" />)}
            {sep}
            {b("Heading", st.h2, () => c().toggleHeading({ level: 2 }).run(), "H2")}
            {b("Subheading", st.h3, () => c().toggleHeading({ level: 3 }).run(), "H3")}
            {b("Small heading", st.h4, () => c().toggleHeading({ level: 4 }).run(), "H4")}
            {sep}
            {b("Bullet list", st.ul, () => c().toggleBulletList().run(), <List className="size-4" />)}
            {b("Numbered list", st.ol, () => c().toggleOrderedList().run(), <ListOrdered className="size-4" />)}
            {b("Link", st.link, () => setPop({ kind: "link", value: String(editor?.getAttributes("link").href ?? ""), alt: "" }), <Link2 className="size-4" />)}
            {b("Image from URL", false, () => setPop({ kind: "image", value: "", alt: "" }), <ImagePlus className="size-4" />)}
            {b("Code", st.code, () => c().toggleCode().run(), <Code className="size-4" />)}
            {sep}
            {b("Insert table", false, () => c().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run(), <TableIcon className="size-4" />, st.table)}
            {st.table && <>
              {b("Add row below", false, () => c().addRowAfter().run(), <RowsIcon className="size-4" />)}
              {b("Add column right", false, () => c().addColumnAfter().run(), <ColumnsIcon className="size-4" />)}
              {b("Delete row", false, () => c().deleteRow().run(), <span className="text-[11px]">−Row</span>)}
              {b("Delete column", false, () => c().deleteColumn().run(), <span className="text-[11px]">−Col</span>)}
              {b("Delete table", false, () => c().deleteTable().run(), <Trash2 className="size-4" />)}
            </>}
            {sep}
            {b("Undo", false, () => c().undo().run(), <Undo2 className="size-4" />, !st.undo)}
            {b("Redo", false, () => c().redo().run(), <Redo2 className="size-4" />, !st.redo)}
          </div>
          {pop && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#e7ece5] p-1.5">
              <input autoFocus value={pop.value} onChange={(e) => setPop({ ...pop, value: e.target.value })}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyPop(); } if (e.key === "Escape") setPop(null); }}
                placeholder={pop.kind === "link" ? "https://… or /shop/…" : "https://…/photo.jpg"} aria-label={pop.kind === "link" ? "Link address" : "Image address (https)"}
                className="h-9 min-w-[200px] flex-1 rounded-lg border border-[#dfe5df] bg-white px-3 text-sm outline-none focus:border-[#0d9482]" />
              {pop.kind === "image" && <input value={pop.alt} onChange={(e) => setPop({ ...pop, alt: e.target.value })} placeholder="Describe the image" aria-label="Image description"
                className="h-9 min-w-[160px] flex-1 rounded-lg border border-[#dfe5df] bg-white px-3 text-sm outline-none focus:border-[#0d9482]" />}
              <button type="button" onClick={applyPop} aria-label="Apply" className="grid size-9 place-items-center rounded-lg bg-[#0d9482] text-white"><Check className="size-4" /></button>
              <button type="button" onClick={() => setPop(null)} aria-label="Cancel" className="grid size-9 place-items-center rounded-lg text-[#5b6675] hover:bg-[#f1f3f5]"><X className="size-4" /></button>
            </div>
          )}
        </div>
      </div>
      <EditorContent editor={editor} />
      <div className="flex items-center justify-between gap-3 border-t border-[#eef1ee] px-3 py-1.5 text-xs text-muted">
        <span>{words} {words === 1 ? "word" : "words"}</span>
        <button type="button" onClick={() => setShowOutput((v) => !v)} aria-expanded={showOutput} className="font-bold text-[#0d9482] hover:underline">Output</button>
      </div>
      {showOutput && <pre className="max-h-64 overflow-auto whitespace-pre-wrap border-t border-[#eef1ee] bg-[#fafbf9] p-3 text-xs text-[#3d4d47]">{html || "-"}</pre>}
    </div>
  );
}
