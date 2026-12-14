"use client";
import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Check, Code, Columns3, Eraser, Image as ImageIcon, ImagePlus, Italic, Link2, Link2Off, List, ListOrdered, Loader2, Minus, Quote, Redo2, Strikethrough, Underline, Undo2, X,
} from "@/lib/icons";
import { Label } from "@/components/ui/label";
import { uploadImage } from "@/lib/upload-image";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  label?: string;
  hint?: string;
  defaultValue?: string | null;
  placeholder?: string;
  /** Needed for image uploads (media/<user id>/…). Without it the image button asks for a link. */
  userId?: string;
  minHeight?: number;
  /** Simple mode for short descriptions: one subheading level, no images, tables, alignment or code. */
  compact?: boolean;
  error?: string;
};

const isHtml = (s: string) => /<\/?(p|h[1-6]|ul|ol|li|strong|em|a|br|blockquote|img)\b/i.test(s);
const plainToHtml = (t: string) =>
  t.split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`).join("");

/** Rich-text editor (TipTap) that keeps its HTML in a hidden input, so it works inside ordinary server-action forms. */
export function RichEditor({ name, label, hint, defaultValue, placeholder = "Start writing…", userId, minHeight = 240, compact = false, error }: Props) {
  const start = (defaultValue ?? "").trim();
  const [html, setHtml] = useState(start ? (isHtml(start) ? start : plainToHtml(start)) : "");
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<{ kind: "link" | "alt" | "image"; value: string; alt?: string } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: compact ? [3] : [1, 2, 3, 4, 5, 6] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener" } },
        ...(compact ? { codeBlock: false, code: false, horizontalRule: false } : {}),
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder }),
      ...(compact ? [] : [TableKit.configure({ table: { resizable: false } }), TextAlign.configure({ types: ["heading", "paragraph"] })]),
    ],
    content: html,
    editorProps: { attributes: { class: "rich-text", "aria-label": label ?? "Content" } },
    onUpdate: ({ editor }) => setHtml(editor.isEmpty ? "" : editor.getHTML()),
  });

  const h1s = (html.match(/<h1[\s>]/g)?.length ?? 0) + 1;
  const words = useEditorState({ editor, selector: ({ editor }) => (editor ? editor.getText().trim().split(/\s+/).filter(Boolean).length : 0) }) ?? 0;

  async function upload(file: File) {
    if (!editor) return;
    if (!userId) return;
    setBusy(true);
    setMsg(null);
    const r = await uploadImage(file, "content");
    setBusy(false);
    if ("error" in r) return setMsg(r.error);
    editor.chain().focus().setImage({ src: r.url, alt: "" }).run();
    setPop({ kind: "alt", value: "" }); // ask for the alt text straight away
  }

  const openLink = () => editor && setPop({ kind: "link", value: (editor.getAttributes("link").href as string | undefined) ?? "" });
  const applyPop = () => {
    if (!editor || !pop) return;
    const v = pop.value.trim();
    if (pop.kind === "link") {
      if (!v) editor.chain().focus().extendMarkRange("link").unsetLink().run();
      else if (/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(v)) editor.chain().focus().extendMarkRange("link").setLink({ href: v }).run();
      else return setMsg("Links start with https://, / (a page on this site), mailto: or tel:");
    } else if (pop.kind === "image") {
      if (!/^https:\/\//.test(v)) return setMsg("Image links must start with https://");
      editor.chain().focus().setImage({ src: v, alt: pop.alt?.trim() ?? "" }).run();
    } else {
      editor.chain().focus().updateAttributes("image", { alt: v }).run();
    }
    setMsg(null);
    setPop(null);
  };

  return (
    <div>
      {label && <Label>{label}</Label>}
      <input type="hidden" name={name} value={html} />
      <div className={cn("rich-editor rounded-xl border bg-white transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15", error ? "border-accent" : "border-input")}>
        {/* Toolbar and link box stay pinned under the dashboard top bar while a long text scrolls */}
        <div className="sticky top-[72px] z-10 rounded-t-xl bg-[#fafbf9] shadow-[0_2px_5px_#12353a12]">
          <Toolbar editor={editor} compact={compact} busy={busy} onLink={openLink} onAlt={() => editor && setPop({ kind: "alt", value: (editor.getAttributes("image").alt as string) ?? "" })} onImage={() => (userId ? fileRef.current?.click() : setPop({ kind: "image", value: "https://", alt: "" }))} />
          {pop && (
            <div className="flex flex-wrap items-center gap-2 border-b border-line bg-[#f3faf8] px-3 py-2">
              <span className="text-[12px] font-semibold text-[#344054]">{pop.kind === "link" ? "Link address" : pop.kind === "image" ? "Image link" : "Alt text"}</span>
              <input
                autoFocus
                value={pop.value}
                onChange={(e) => setPop({ ...pop, value: e.target.value })}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyPop(); } if (e.key === "Escape") setPop(null); }}
                placeholder={pop.kind === "link" ? "https://… or /blog/… for a page on this site" : pop.kind === "image" ? "https://…/photo.jpg" : "Describe the image for screen readers and Google"}
                aria-label={pop.kind === "link" ? "Link address" : pop.kind === "image" ? "Image link" : "Image description"}
                className="h-9 min-w-[200px] flex-1 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm outline-none focus:border-brand"
              />
              {pop.kind === "image" && (
                <input value={pop.alt ?? ""} onChange={(e) => setPop({ ...pop, alt: e.target.value })} placeholder="Describe the image" aria-label="Image description" className="h-9 min-w-[180px] flex-1 rounded-lg border border-[#e2e8f0] bg-white px-3 text-sm outline-none focus:border-brand" />
              )}
              <button type="button" onClick={applyPop} className="inline-flex h-9 items-center gap-1 rounded-lg bg-brand px-3 text-xs font-bold text-white"><Check className="size-4" /> Apply</button>
              {pop.kind === "link" && editor?.isActive("link") && (
                <button type="button" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); setPop(null); }} className="h-9 rounded-lg px-2 text-xs font-bold text-accent">Remove link</button>
              )}
              <button type="button" onClick={() => setPop(null)} aria-label="Cancel" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-white"><X className="size-4" /></button>
            </div>
          )}
        </div>
        <div className="px-4 py-3" style={{ ["--editor-min" as string]: `${minHeight}px` }}>
          <EditorContent editor={editor} />
        </div>
        <div className="flex items-center justify-between rounded-b-xl border-t border-line bg-[#fafbf9] px-3 py-1.5 text-[11px] text-muted">
          <span>{words} {words === 1 ? "word" : "words"}</span>
          <span className="hidden sm:inline">{h1s > 1 ? "This page’s title is already its Heading 1; use Heading 2 for sections." : "Tip: Ctrl+B bold · Ctrl+I italic · Ctrl+K link"}</span>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {(error || msg) && <p className="mt-1 text-xs text-accent">{error ?? msg}</p>}
      <LinkShortcut editor={editor} onLink={openLink} />
    </div>
  );
}

function LinkShortcut({ editor, onLink }: { editor: Editor | null; onLink: () => void }) {
  useEffect(() => {
    const el = editor?.view.dom;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); onLink(); }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [editor, onLink]);
  return null;
}

const STYLES = [["p", "Paragraph"], ["1", "Heading 1"], ["2", "Heading 2"], ["3", "Heading 3"], ["4", "Heading 4"], ["5", "Heading 5"], ["6", "Heading 6"]] as const;

function Toolbar({ editor, compact, busy, onImage, onLink, onAlt }: { editor: Editor | null; compact: boolean; busy: boolean; onImage: () => void; onLink: () => void; onAlt: () => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      style: (([1, 2, 3, 4, 5, 6] as const).find((l) => e?.isActive("heading", { level: l })) ?? "p").toString(),
      img: e?.isActive("image") ?? false,
      align: (["center", "right", "justify"] as const).find((a) => e?.isActive({ textAlign: a })) ?? "left",
      b: e?.isActive("bold") ?? false, i: e?.isActive("italic") ?? false, u: e?.isActive("underline") ?? false, st: e?.isActive("strike") ?? false,
      ul: e?.isActive("bulletList") ?? false, ol: e?.isActive("orderedList") ?? false, q: e?.isActive("blockquote") ?? false, code: e?.isActive("codeBlock") ?? false,
      link: e?.isActive("link") ?? false, table: e?.isActive("table") ?? false, undo: e?.can().undo() ?? false, redo: e?.can().redo() ?? false,
    }),
  });
  if (!editor || !s) return <div className="h-11 border-b border-line bg-[#fafbf9]" />;
  const c = () => editor.chain().focus();
  return (
    <div className="flex flex-wrap items-center gap-0.5 rounded-t-xl border-b border-line bg-[#fafbf9] px-1.5 py-1.5" role="toolbar" aria-label="Formatting">
      <select
        aria-label="Text style"
        value={s.style}
        onMouseDown={(e) => e.stopPropagation()}
        onChange={(e) => { const v = e.target.value; if (v === "p") c().setParagraph().run(); else c().setHeading({ level: Number(v) as 1 | 2 | 3 | 4 | 5 | 6 }).run(); }}
        className="h-8 rounded-lg border border-line bg-white px-2 text-[13px] font-semibold text-[#344054] outline-none focus:border-brand"
      >
        {STYLES.filter(([v]) => !compact || v === "p" || v === "3").map(([v, l]) => <option key={v} value={v}>{compact && v === "3" ? "Subheading" : l}</option>)}
      </select>
      <Sep />
      <Btn on={s.b} label="Bold" onClick={() => c().toggleBold().run()}><Bold /></Btn>
      <Btn on={s.i} label="Italic" onClick={() => c().toggleItalic().run()}><Italic /></Btn>
      <Btn on={s.u} label="Underline" onClick={() => c().toggleUnderline().run()}><Underline /></Btn>
      <Btn on={s.st} label="Strikethrough" onClick={() => c().toggleStrike().run()}><Strikethrough /></Btn>
      <Sep />
      <Btn on={s.ul} label="Bullet list" onClick={() => c().toggleBulletList().run()}><List /></Btn>
      <Btn on={s.ol} label="Numbered list" onClick={() => c().toggleOrderedList().run()}><ListOrdered /></Btn>
      <Btn on={s.q} label="Quote" onClick={() => c().toggleBlockquote().run()}><Quote /></Btn>
      <Sep />
      {!compact && (
        <>
          <Sep />
          <Btn on={s.align === "left"} label="Align left" onClick={() => c().setTextAlign("left").run()}><AlignLeft /></Btn>
          <Btn on={s.align === "center"} label="Centre" onClick={() => c().setTextAlign("center").run()}><AlignCenter /></Btn>
          <Btn on={s.align === "right"} label="Align right" onClick={() => c().setTextAlign("right").run()}><AlignRight /></Btn>
          <Btn on={s.align === "justify"} label="Justify" onClick={() => c().setTextAlign("justify").run()}><AlignJustify /></Btn>
        </>
      )}
      <Sep />
      <Btn on={s.link} label="Add link (Ctrl+K)" onClick={onLink}><Link2 /></Btn>
      {s.link && <Btn label="Remove link" onClick={() => c().extendMarkRange("link").unsetLink().run()}><Link2Off /></Btn>}
      {!compact && (
        <>
          <Btn label="Insert image" onClick={onImage} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}</Btn>
          {s.img && <Btn on label="Image alt text" onClick={onAlt}><ImageIcon /></Btn>}
          <Btn label="Divider" onClick={() => c().setHorizontalRule().run()}><Minus /></Btn>
          <Btn on={s.code} label="Code block" onClick={() => c().toggleCodeBlock().run()}><Code /></Btn>
          <Btn on={s.table} label="Insert table" onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Columns3 /></Btn>
          {s.table && (
            <span className="flex items-center gap-0.5 rounded-lg bg-white px-1 text-[11px] font-semibold text-[#3d4a42] ring-1 ring-line">
              <button type="button" className="rounded px-1.5 py-1 hover:text-brand" onMouseDown={(e) => e.preventDefault()} onClick={() => c().addRowAfter().run()}>+ Row</button>
              <button type="button" className="rounded px-1.5 py-1 hover:text-brand" onMouseDown={(e) => e.preventDefault()} onClick={() => c().addColumnAfter().run()}>+ Column</button>
              <button type="button" className="rounded px-1.5 py-1 hover:text-brand" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteRow().run()}>− Row</button>
              <button type="button" className="rounded px-1.5 py-1 hover:text-brand" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteColumn().run()}>− Column</button>
              <button type="button" className="rounded px-1.5 py-1 text-accent" onMouseDown={(e) => e.preventDefault()} onClick={() => c().deleteTable().run()}>Delete table</button>
            </span>
          )}
        </>
      )}
      <Btn label="Clear formatting" onClick={() => c().unsetAllMarks().clearNodes().run()}><Eraser /></Btn>
      <span className="ml-auto flex">
        <Btn label="Undo" onClick={() => c().undo().run()} disabled={!s.undo}><Undo2 /></Btn>
        <Btn label="Redo" onClick={() => c().redo().run()} disabled={!s.redo}><Redo2 /></Btn>
      </span>
    </div>
  );
}

function Btn({ on, label, onClick, disabled, children }: { on?: boolean; label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("grid size-8 place-items-center rounded-lg text-[#3d4a42] transition hover:bg-white hover:text-brand disabled:opacity-35 [&_svg]:size-[17px]", on && "bg-white text-brand shadow-sm ring-1 ring-line")}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-1 h-5 w-px bg-line" aria-hidden />;
