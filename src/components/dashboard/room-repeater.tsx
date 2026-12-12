"use client";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { BedDouble, ChevronDown, ChevronUp, GripVertical, ImageUp, Loader2, Minus, Plus, Trash2, Users, Wallet, X } from "@/lib/icons";
import { BED_TYPES, MEAL_PLANS, ROOM_AMENITY_GROUPS, ROOM_TYPES } from "@/lib/choices";
import { uploadImage } from "@/lib/upload-image";
import type { Room } from "@/lib/types";
import { cn } from "@/lib/utils";

type Row = Room & { key: string; open: boolean };
const blank = (key: string): Row => ({ key, open: false, name: "", price: null, sleeps: 2 });
const fmt = (n: number | null) => (n == null ? "" : n.toLocaleString("en-KE"));
const MAX_ROOMS = 30;

const inputCls = "h-12 w-full rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-[15px] text-[#101828] outline-none transition placeholder:text-[#98a2b3] focus:border-brand focus:shadow-[0_0_0_4px_#0d948222]";
const labelCls = "mb-1.5 block text-[13px] font-semibold text-[#344054]";

function problems(r: Row, all: Row[]) {
  const e: { name?: string; price?: string } = {};
  const touched = r.name.trim() || r.price != null;
  if (touched && !r.name.trim()) e.name = "Give this room a name.";
  if (r.name.trim() && all.filter((x) => x.name.trim().toLowerCase() === r.name.trim().toLowerCase()).length > 1) e.name = "Two rooms have this name.";
  if (r.price != null && (r.price < 100 || r.price > 10_000_000)) e.price = "Enter a nightly price between KSh 100 and 10,000,000.";
  return e;
}

/**
 * Room list for hotel and lodge forms: add, reorder (drag or arrows), remove, and open extra details per room.
 * Saves everything as JSON in one hidden "rooms" field.
 */
export function RoomRepeater({ defaultValue = [], error }: { defaultValue?: Room[]; error?: string }) {
  // Keys come from useId so the server and browser render the same field ids
  const listId = useId().replace(/:/g, "");
  const seq = useRef(0);
  const next = () => `${listId}-n${++seq.current}`;
  const [rows, setRows] = useState<Row[]>(() => (defaultValue.length ? defaultValue.map((r, i) => ({ ...blank(`${listId}-${i}`), ...r })) : [blank(`${listId}-0`)]));
  const drag = useRef<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  const update = (i: number, patch: Partial<Row>) => setRows((x) => x.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (from: number, to: number) => setRows((x) => {
    if (to < 0 || to >= x.length || from === to) return x;
    const next = [...x];
    const [r] = next.splice(from, 1);
    next.splice(to, 0, r);
    return next;
  });
  const saved = rows
    .filter((r) => r.name.trim())
    .map(({ key: _k, open: _o, ...r }) => r); // eslint-disable-line @typescript-eslint/no-unused-vars
  const prices = saved.map((r) => r.price).filter((p): p is number => p != null);

  return (
    <section className="rounded-2xl border border-[#e2e8f0] bg-white p-5 md:p-6">
      <input type="hidden" name="rooms" value={JSON.stringify(saved)} />
      <datalist id={`${listId}-types`}>{ROOM_TYPES.map((t) => <option key={t} value={t} />)}</datalist>
      <datalist id={`${listId}-beds`}>{BED_TYPES.map((t) => <option key={t} value={t} />)}</datalist>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand"><BedDouble className="size-5" /></span>
          <div>
            <h3 className="text-[15px] font-bold text-[#101828]">Rooms & pricing</h3>
            <p className="mt-0.5 text-[13px] text-[#667085]">Add each room type with its nightly rate. Drag to change the order guests see.</p>
          </div>
        </div>
        <span className="rounded-full bg-brand-mint px-3 py-1 text-xs font-bold text-brand">
          {saved.length} {saved.length === 1 ? "room type" : "room types"}{prices.length ? ` · from KSh ${fmt(Math.min(...prices))}` : ""}
        </span>
      </header>

      <div className="mt-5 hidden grid-cols-[28px_minmax(0,1fr)_200px_150px_92px] gap-3 px-1 text-[12px] font-semibold text-[#667085] md:grid">
        <span /><span>Room type</span><span>Price per night (KSh)</span><span>Sleeps</span><span className="text-right">Actions</span>
      </div>

      <ol className="mt-2 space-y-3">
        {rows.map((r, i) => {
          const err = problems(r, rows);
          return (
            <li
              key={r.key}
              onDragOver={(e) => { if (drag.current == null) return; e.preventDefault(); if (drag.current !== i) { move(drag.current, i); drag.current = i; setDragging(i); } }}
              onDrop={(e) => e.preventDefault()}
              className={cn("rounded-2xl border bg-[#f8fafc] p-3 transition md:p-3.5", dragging === i ? "border-brand shadow-[0_10px_30px_-12px_#0d948260]" : "border-[#e2e8f0]")}
            >
              <div className="grid gap-3 md:grid-cols-[28px_minmax(0,1fr)_200px_150px_92px] md:items-start">
                <div className="flex items-center justify-between md:block">
                  <span
                    draggable
                    onDragStart={(e) => { drag.current = i; setDragging(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", r.key); }}
                    onDragEnd={() => { drag.current = null; setDragging(null); }}
                    className="mt-3 hidden cursor-grab text-[#98a2b3] hover:text-brand active:cursor-grabbing md:block"
                    title="Drag to reorder"
                    aria-hidden
                  >
                    <GripVertical className="size-5" />
                  </span>
                  <span className="text-[13px] font-bold text-[#344054] md:hidden">Room {i + 1}</span>
                  <span className="flex gap-1 md:hidden">
                    <IconBtn label="Move up" onClick={() => move(i, i - 1)} disabled={i === 0}><ChevronUp /></IconBtn>
                    <IconBtn label="Move down" onClick={() => move(i, i + 1)} disabled={i === rows.length - 1}><ChevronDown /></IconBtn>
                  </span>
                </div>

                <div>
                  <label className={cn(labelCls, "md:sr-only")} htmlFor={`${r.key}-name`}>Room type</label>
                  <input
                    id={`${r.key}-name`}
                    list={`${listId}-types`}
                    value={r.name}
                    maxLength={80}
                    required={r.price != null}
                    onChange={(e) => update(i, { name: e.target.value })}
                    placeholder="Choose or type, e.g. Twin room"
                    aria-invalid={!!err.name}
                    className={cn(inputCls, err.name && "border-[#d02228]")}
                  />
                  {err.name && <p className="mt-1 text-xs font-medium text-[#d02228]">{err.name}</p>}
                </div>

                <div>
                  <label className={cn(labelCls, "md:sr-only")} htmlFor={`${r.key}-price`}>Price per night (KSh)</label>
                  <div className={cn("flex h-12 items-center rounded-xl border border-[#e2e8f0] bg-white transition focus-within:border-brand focus-within:shadow-[0_0_0_4px_#0d948222]", err.price && "border-[#d02228]")}>
                    <span className="flex h-full items-center gap-1 border-r border-[#e2e8f0] px-3 text-[13px] font-semibold text-[#667085]"><Wallet className="size-4" /> KSh</span>
                    <input
                      id={`${r.key}-price`}
                      inputMode="numeric"
                      value={fmt(r.price ?? null)}
                      onChange={(e) => { const d = e.target.value.replace(/\D/g, "").slice(0, 8); update(i, { price: d ? Number(d) : null }); }}
                      placeholder="12,000"
                      aria-invalid={!!err.price}
                      className="h-full w-full min-w-0 bg-transparent px-3 text-[15px] font-semibold text-[#101828] outline-none placeholder:font-normal placeholder:text-[#98a2b3]"
                    />
                  </div>
                  {err.price && <p className="mt-1 text-xs font-medium text-[#d02228]">{err.price}</p>}
                </div>

                <div>
                  <span className={cn(labelCls, "md:sr-only")}>Sleeps</span>
                  <div className="flex h-12 items-center justify-between rounded-xl border border-[#e2e8f0] bg-white px-1.5">
                    <IconBtn label="Fewer guests" onClick={() => update(i, { sleeps: Math.max(1, (r.sleeps ?? 1) - 1) })} disabled={(r.sleeps ?? 1) <= 1}><Minus /></IconBtn>
                    <span className="flex items-center gap-1 text-[15px] font-bold text-[#101828]" aria-live="polite"><Users className="size-4 text-[#667085]" /> {r.sleeps ?? 1}</span>
                    <IconBtn label="More guests" onClick={() => update(i, { sleeps: Math.min(50, (r.sleeps ?? 1) + 1) })} disabled={(r.sleeps ?? 1) >= 50}><Plus /></IconBtn>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 md:h-12">
                  <button
                    type="button"
                    onClick={() => update(i, { open: !r.open })}
                    aria-expanded={r.open}
                    className={cn("inline-flex h-10 items-center gap-1 rounded-xl px-3 text-[13px] font-semibold transition md:px-2.5", r.open ? "bg-brand-mint text-brand" : "text-[#344054] hover:bg-white")}
                  >
                    <span className="md:sr-only">Details</span> {r.open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRows((x) => (x.length === 1 ? [blank(next())] : x.filter((_, j) => j !== i)))}
                    aria-label={`Remove ${r.name || "this room"}`}
                    title="Remove room"
                    className="grid size-10 place-items-center rounded-xl text-[#d02228] transition hover:bg-[#fef3f2]"
                  >
                    <Trash2 className="size-[18px]" />
                  </button>
                </div>
              </div>

              {r.open && <RoomDetails r={r} bedsList={`${listId}-beds`} onChange={(patch) => update(i, patch)} />}
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={() => setRows((x) => [...x, blank(next())])}
        disabled={rows.length >= MAX_ROOMS}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#b9dcd5] text-[15px] font-bold text-brand transition hover:border-brand hover:bg-brand-mint/50 disabled:opacity-50"
      >
        <Plus className="size-5" /> Add another room
      </button>
      {error && <p className="mt-2 text-xs font-semibold text-[#d02228]" role="alert">{error}</p>}
    </section>
  );
}

function RoomDetails({ r, bedsList, onChange }: { r: Row; bedsList: string; onChange: (p: Partial<Row>) => void }) {
  const [busy, setBusy] = useState(false);
  const [upErr, setUpErr] = useState<string | null>(null);
  const photos = r.photos ?? [];
  const amen = r.amenities ?? [];
  const toggle = (a: string) => onChange({ amenities: amen.includes(a) ? amen.filter((x) => x !== a) : [...amen, a].slice(0, 20) });
  return (
    <div className="mt-3 grid gap-4 rounded-xl border border-[#e2e8f0] bg-white p-4 md:grid-cols-3">
      <div>
        <label className={labelCls} htmlFor={`${r.key}-beds`}>Bed configuration</label>
        <input id={`${r.key}-beds`} list={bedsList} value={r.beds ?? ""} maxLength={60} onChange={(e) => onChange({ beds: e.target.value })} placeholder="e.g. 2 single beds" className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor={`${r.key}-meal`}>Meal plan</label>
        <select id={`${r.key}-meal`} value={r.meal_plan ?? ""} onChange={(e) => onChange({ meal_plan: e.target.value })} className={inputCls}>
          {MEAL_PLANS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div>
        <label className={labelCls} htmlFor={`${r.key}-units`}>Rooms of this type</label>
        <input id={`${r.key}-units`} type="number" min={1} max={999} value={r.units ?? ""} onChange={(e) => onChange({ units: e.target.value ? Math.max(1, Math.min(999, Number(e.target.value))) : null })} placeholder="e.g. 6" className={inputCls} />
      </div>
      <div className="md:col-span-3">
        <label className={labelCls} htmlFor={`${r.key}-desc`}>Room description</label>
        <textarea id={`${r.key}-desc`} rows={3} maxLength={600} value={r.description ?? ""} onChange={(e) => onChange({ description: e.target.value })} placeholder="Size, view, what makes this room special…" className={cn(inputCls, "h-auto py-3")} />
        <p className="mt-1 text-right text-[11px] text-[#667085]">{(r.description ?? "").length}/600</p>
      </div>
      <div className="md:col-span-3">
        <span className={labelCls}>Room amenities <span className="font-normal text-[#667085]">({amen.length} selected)</span></span>
        <div className="flex flex-wrap gap-2">
          {ROOM_AMENITY_GROUPS[0].items.map((a) => (
            <button key={a} type="button" role="checkbox" aria-checked={amen.includes(a)} onClick={() => toggle(a)}
              className={cn("rounded-full border px-3 py-1.5 text-[13px] transition", amen.includes(a) ? "border-brand bg-[#ecfdf3] font-semibold text-brand" : "border-[#e2e8f0] text-[#344054] hover:border-[#b9dcd5]")}>
              {a}
            </button>
          ))}
        </div>
      </div>
      <div className="md:col-span-3">
        <span className={labelCls}>Room photos <span className="font-normal text-[#667085]">(up to 6)</span></span>
        <div className="flex flex-wrap gap-2">
          {photos.map((u) => (
            <div key={u} className="relative size-20 overflow-hidden rounded-xl bg-[#f2f4f7]">
              <Image src={u} alt="" fill sizes="80px" className="object-cover" />
              <button type="button" onClick={() => onChange({ photos: photos.filter((p) => p !== u) })} aria-label="Remove photo" className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-white/95 text-[#d02228] shadow"><X className="size-3.5" /></button>
            </div>
          ))}
          {photos.length < 6 && (
            <label className="grid size-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-[#d0d5dd] text-center text-[11px] font-semibold text-[#667085] hover:border-brand hover:text-brand">
              <span>{busy ? <Loader2 className="mx-auto size-5 animate-spin" /> : <ImageUp className="mx-auto size-5" />}{busy ? "Uploading" : "Add"}</span>
              <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={busy}
                onChange={async (e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, 6 - photos.length);
                  if (!files.length) return;
                  setBusy(true); setUpErr(null);
                  const added: string[] = [];
                  for (const f of files) { const res = await uploadImage(f); if ("error" in res) setUpErr(res.error); else added.push(res.url); }
                  onChange({ photos: [...photos, ...added].slice(0, 6) });
                  setBusy(false); e.target.value = "";
                }} />
            </label>
          )}
        </div>
        {upErr && <p className="mt-1 text-xs text-[#d02228]">{upErr}</p>}
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className="grid size-9 place-items-center rounded-lg text-[#344054] transition hover:bg-brand-mint hover:text-brand disabled:opacity-30 [&_svg]:size-4">
      {children}
    </button>
  );
}
