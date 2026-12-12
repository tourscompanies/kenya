"use client";
import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import {
  Bold, Code, Columns3, Heading2, Heading3, ImagePlus, Italic, Link2, Link2Off, List, ListOrdered, Loader2, Minus, Pilcrow, Quote, Redo2, Strikethrough, Underline, Undo2,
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
  /** Simple mode for short descriptions: no headings 2/3 split, no images or code. */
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
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: compact ? [3] : [2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener" } },
        ...(compact ? { codeBlock: false, code: false, horizontalRule: false } : {}),
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder }),
      ...(compact ? [] : [TableKit.configure({ table: { resizable: false } })]),
    ],
    content: html,
    editorProps: { attributes: { class: "rich-text", "aria-label": label ?? "Content" } },
    onUpdate: ({ editor }) => setHtml(editor.isEmpty ? "" : editor.getHTML()),
  });

  const words = useEditorState({ editor, selector: ({ editor }) => (editor ? editor.getText().trim().split(/\s+/).filter(Boolean).length : 0) }) ?? 0;

  async function upload(file: File) {
    if (!editor) return;
    if (!userId) return;
    setBusy(true);
    setMsg(null);
    const r = await uploadImage(file, "content");
    setBusy(false);
    if ("error" in r) return setMsg(r.error);
    const alt = window.prompt("Describe the image for screen readers and Google (alt text):", "") ?? "";
    editor.chain().focus().setImage({ src: r.url, alt }).run();
  }

  return (
    <div>
      {label && <Label>{label}</Label>}
      <input type="hidden" name={name} value={html} />
      <div className={cn("rich-editor overflow-hidden rounded-xl border bg-white transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15", error ? "border-accent" : "border-input")}>
        <Toolbar editor={editor} compact={compact} busy={busy} onImage={() => (userId ? fileRef.current?.click() : addImageByUrl(editor))} />
        <div className="max-h-[70vh] overflow-y-auto px-4 py-3" style={{ ["--editor-min" as string]: `${minHeight}px` }}>
          <EditorContent editor={editor} />
        </div>
        <div className="flex items-center justify-between border-t border-line bg-[#fafbf9] px-3 py-1.5 text-[11px] text-muted">
          <span>{words} {words === 1 ? "word" : "words"}</span>
          <span className="hidden sm:inline">Tip: Ctrl+B bold · Ctrl+I italic · Ctrl+K link</span>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {(error || msg) && <p className="mt-1 text-xs text-accent">{error ?? msg}</p>}
      <LinkShortcut editor={editor} />
    </div>
  );
}

function addImageByUrl(editor: Editor | null) {
  if (!editor) return;
  const src = window.prompt("Image link (https://…)", "https://");
  if (!src || !/^https:\/\//.test(src)) return;
  const alt = window.prompt("Describe the image (alt text):", "") ?? "";
  editor.chain().focus().setImage({ src, alt }).run();
}

function setLink(editor: Editor | null) {
  if (!editor) return;
  const prev = (editor.getAttributes("link").href as string | undefined) ?? "";
  const url = window.prompt("Link address (https://…, /companies, mailto: or tel:)", prev || "https://");
  if (url === null) return;
  if (!url.trim() || url === "https://") return void editor.chain().focus().extendMarkRange("link").unsetLink().run();
  editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
}

function LinkShortcut({ editor }: { editor: Editor | null }) {
  useEffect(() => {
    const el = editor?.view.dom;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setLink(editor); }
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [editor]);
  return null;
}

function Toolbar({ editor, compact, busy, onImage }: { editor: Editor | null; compact: boolean; busy: boolean; onImage: () => void }) {
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      p: e?.isActive("paragraph") ?? false, h2: e?.isActive("heading", { level: 2 }) ?? false, h3: e?.isActive("heading", { level: 3 }) ?? false,
      b: e?.isActive("bold") ?? false, i: e?.isActive("italic") ?? false, u: e?.isActive("underline") ?? false, st: e?.isActive("strike") ?? false,
      ul: e?.isActive("bulletList") ?? false, ol: e?.isActive("orderedList") ?? false, q: e?.isActive("blockquote") ?? false, code: e?.isActive("codeBlock") ?? false,
      link: e?.isActive("link") ?? false, table: e?.isActive("table") ?? false, undo: e?.can().undo() ?? false, redo: e?.can().redo() ?? false,
    }),
  });
  if (!editor || !s) return <div className="h-11 border-b border-line bg-[#fafbf9]" />;
  const c = () => editor.chain().focus();
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-line bg-[#fafbf9] px-1.5 py-1.5" role="toolbar" aria-label="Formatting">
      {!compact && <Btn on={s.p} label="Paragraph" onClick={() => c().setParagraph().run()}><Pilcrow /></Btn>}
      {!compact && <Btn on={s.h2} label="Heading" onClick={() => c().toggleHeading({ level: 2 }).run()}><Heading2 /></Btn>}
      <Btn on={s.h3} label="Subheading" onClick={() => c().toggleHeading({ level: 3 }).run()}><Heading3 /></Btn>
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
      <Btn on={s.link} label="Add link" onClick={() => setLink(editor)}><Link2 /></Btn>
      {s.link && <Btn label="Remove link" onClick={() => c().extendMarkRange("link").unsetLink().run()}><Link2Off /></Btn>}
      {!compact && (
        <>
          <Btn label="Insert image" onClick={onImage} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}</Btn>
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
