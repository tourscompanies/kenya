"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, X } from "lucide-react";
import { bulkAdmin } from "@/app/actions/bulk";
import { cn } from "@/lib/utils";

export type BulkOp = {
  op: string;
  label: string;
  tone?: "default" | "danger";
  /** "{n}" is replaced by the number selected. */
  confirm?: string;
  /** Shows a dropdown; the chosen value is appended to op as "op:value". */
  options?: [string, string][];
};

type Ctx = { selected: Set<string>; toggle: (id: string, on?: boolean) => void; register: (id: string) => () => void; all: string[]; setMany: (ids: string[], on: boolean) => void };
const BulkCtx = createContext<Ctx | null>(null);

/**
 * Wrap any server-rendered admin list: put <SelectAll/> in the header and <RowCheck id/> in each row.
 * The toolbar appears when rows are selected. `run` defaults to the generic bulkAdmin(table, ids, op).
 */
export function Bulk({ table, ops, run, children }: { table?: string; ops: BulkOp[]; run?: (ids: string[], op: string) => Promise<{ ok: boolean; message?: string }>; children: React.ReactNode }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [all, setAll] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const toggle = useCallback((id: string, on?: boolean) => setSelected((s) => { const n = new Set(s); if (on ?? !n.has(id)) n.add(id); else n.delete(id); return n; }), []);
  const setMany = useCallback((ids: string[], on: boolean) => setSelected((s) => { const n = new Set(s); ids.forEach((i) => (on ? n.add(i) : n.delete(i))); return n; }), []);
  const register = useCallback((id: string) => { setAll((a) => (a.includes(id) ? a : [...a, id])); return () => { setAll((a) => a.filter((x) => x !== id)); setSelected((s) => { if (!s.has(id)) return s; const n = new Set(s); n.delete(id); return n; }); }; }, []);
  const ctx = useMemo(() => ({ selected, toggle, register, all, setMany }), [selected, toggle, register, all, setMany]);
  const ids = [...selected];
  const exec = (o: BulkOp, value?: string) => {
    const op = value ? `${o.op}:${value}` : o.op;
    if (o.confirm && !window.confirm(o.confirm.replace("{n}", String(ids.length)))) return;
    start(async () => {
      const r = run ? await run(ids, op) : await bulkAdmin(table!, ids, op);
      setMsg({ ok: r.ok, text: r.message ?? (r.ok ? "Done." : "Something went wrong.") });
      if (r.ok) setSelected(new Set());
      router.refresh();
    });
  };
  return (
    <BulkCtx.Provider value={ctx}>
      {ids.length > 0 ? (
        <div className="sticky top-2 z-20 mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-brand-deep px-2.5 py-2 text-sm text-white shadow-[0_10px_30px_-14px_#075e53]">
          <span className="inline-flex h-9 items-center gap-2 rounded-lg bg-white/10 pl-3 pr-1 text-[13px] font-bold">
            {ids.length} selected
            <button type="button" onClick={() => setSelected(new Set())} className="grid size-7 place-items-center rounded-md hover:bg-white/15" aria-label="Clear selection"><X className="size-4" /></button>
          </span>
          {ops.map((o) =>
            o.options ? (
              <select key={o.op} disabled={pending} value="" aria-label={o.label} onChange={(e) => e.target.value && exec(o, e.target.value)} className="h-9 rounded-lg bg-white px-2.5 text-[13px] font-bold text-brand-deep">
                <option value="">{o.label}…</option>
                {o.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            ) : (
              <button key={o.op} type="button" disabled={pending} onClick={() => exec(o)} className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-bold disabled:opacity-50", o.tone === "danger" ? "ml-auto bg-accent text-white hover:bg-accent-dark" : "bg-white text-brand-deep hover:bg-brand-mint")}>
                {o.tone === "danger" && <Trash2 className="size-4" />}{o.label}
              </button>
            ),
          )}
          {pending && <Loader2 className="size-4 animate-spin" />}
        </div>
      ) : msg ? (
        <p role="status" className={cn("mb-3 rounded-lg px-3 py-2 text-sm font-semibold", msg.ok ? "bg-brand-mint text-brand" : "bg-accent-soft text-accent")}>{msg.text}</p>
      ) : null}
      {children}
    </BulkCtx.Provider>
  );
}

export function SelectAll() {
  const c = useContext(BulkCtx);
  if (!c) return null;
  const on = c.all.length > 0 && c.all.every((i) => c.selected.has(i));
  const some = !on && c.all.some((i) => c.selected.has(i));
  return <input type="checkbox" aria-label="Select all on this page" className="size-4 accent-[#0d9482]" checked={on} ref={(el) => { if (el) el.indeterminate = some; }} onChange={(e) => c.setMany(c.all, e.target.checked)} />;
}

export function RowCheck({ id, label }: { id: string; label?: string }) {
  const c = useContext(BulkCtx);
  useEffect(() => c?.register(id), [c?.register, id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return null;
  return <input type="checkbox" aria-label={label ? `Select ${label}` : "Select row"} className="size-4 accent-[#0d9482]" checked={c.selected.has(id)} onChange={(e) => c.toggle(id, e.target.checked)} />;
}
