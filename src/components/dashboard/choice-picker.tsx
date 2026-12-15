"use client";
import { useMemo, useState } from "react";
import { Check, Plus, Search, X, type LucideIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

export type ChoiceGroup = { title: string; icon?: LucideIcon; items: readonly string[] };

const norm = (s: string) => s.trim().toLowerCase();

/**
 * Tick-box picker for amenities, features, inclusions and similar lists.
 * Writes the chosen items to one hidden field, one per line, so the server keeps reading it like the old text box.
 */
export function ChoicePicker({
  name, title, subtitle, icon: Icon, groups, defaultValue = [], max = 40, customLabel = "Add your own", customPlaceholder = "Type and press Enter", error, compact = false, customFirst = false,
}: {
  name: string; title: string; subtitle?: string; icon?: LucideIcon; groups: ChoiceGroup[]; defaultValue?: string[]; max?: number;
  customLabel?: string; customPlaceholder?: string; error?: string; compact?: boolean;
  /** Show the "add your own" box at the top with a label (for lists where custom items are common). */
  customFirst?: boolean;
}) {
  const known = useMemo(() => new Map(groups.flatMap((g) => g.items.map((i) => [norm(i), i] as const))), [groups]);
  // Keep the catalogue spelling for known items; anything else is a custom item
  const [picked, setPicked] = useState<string[]>(() => Array.from(new Set(defaultValue.map((v) => known.get(norm(v)) ?? v.trim()).filter(Boolean))));
  const [q, setQ] = useState("");
  const [custom, setCustom] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const has = (v: string) => picked.some((p) => norm(p) === norm(v));
  const toggle = (v: string) => {
    setNote(null);
    if (has(v)) return setPicked((x) => x.filter((p) => norm(p) !== norm(v)));
    if (picked.length >= max) return setNote(`You can choose up to ${max}.`);
    setPicked((x) => [...x, v]);
  };
  // Several items can be added at once, separated by commas, semicolons or new lines.
  const addCustom = () => {
    const parts = custom.split(/[,;\n]/).map((v) => v.trim().replace(/\s+/g, " ")).filter(Boolean);
    if (!parts.length) return;
    if (parts.some((v) => v.length > 80)) return setNote("Keep each item under 80 characters.");
    setNote(null);
    setPicked((x) => {
      const next = [...x];
      for (const v of parts) {
        const canonical = known.get(norm(v)) ?? v;
        if (next.some((p) => norm(p) === norm(canonical))) continue;
        if (next.length >= max) { setNote(`You can choose up to ${max}.`); break; }
        next.push(canonical);
      }
      return next;
    });
    setCustom("");
  };
  const extras = picked.filter((p) => !known.has(norm(p)));
  const match = (i: string) => !q || norm(i).includes(norm(q));

  const customBox = (
    <div className={cn("flex flex-wrap items-center gap-2", customFirst ? "mt-4 rounded-xl bg-accent-50/60 p-3 ring-1 ring-accent-100" : "mt-5 border-t border-[#eef2f6] pt-4")}>
      {customFirst ? <label htmlFor={`${name}-custom`} className="w-full text-sm font-bold text-ink">{customLabel} <span className="font-normal text-muted">· separate several with commas</span></label> : <label className="sr-only" htmlFor={`${name}-custom`}>{customLabel}</label>}
      <input
        id={`${name}-custom`}
        value={custom}
        onChange={(e) => setCustom(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }}
        placeholder={customPlaceholder}
        className="h-11 min-w-0 flex-1 rounded-xl border border-[#e2e8f0] bg-white px-3.5 text-sm outline-none transition focus:border-brand focus:shadow-[0_0_0_4px_#0d948222]"
      />
      <button type="button" onClick={addCustom} className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-brand px-4 text-sm font-bold text-brand transition hover:bg-brand hover:text-white">
        <Plus className="size-4" /> {customFirst ? "Add" : customLabel}
      </button>
    </div>
  );

  return (
    <section className="rounded-2xl border border-[#e2e8f0] bg-white p-5 md:p-6">
      <input type="hidden" name={name} value={picked.join("\n")} />
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {Icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand"><Icon className="size-5" /></span>}
          <div>
            <h3 className="text-[16px] font-bold text-[#101828]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[14px] text-[#667085]">{subtitle}</p>}
          </div>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-bold", picked.length ? "bg-brand-mint text-brand" : "bg-[#f2f4f7] text-[#667085]")} aria-live="polite">
          {picked.length} selected
        </span>
      </header>

      {customFirst && customBox}

      {!compact && (
        <label className="mt-4 flex h-11 items-center gap-2.5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 transition focus-within:border-brand focus-within:bg-white focus-within:shadow-[0_0_0_4px_#0d948222]">
          <Search className="size-4 text-[#98a2b3]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${title.toLowerCase()}`} aria-label={`Search ${title}`} className="w-full bg-transparent text-sm outline-none placeholder:text-[#98a2b3]" />
          {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="text-[#98a2b3] hover:text-ink"><X className="size-4" /></button>}
        </label>
      )}

      <div className={cn("mt-5 grid gap-x-6 gap-y-5", groups.length > 1 && "md:grid-cols-2 xl:grid-cols-3")}>
        {groups.map((g) => {
          const items = g.items.filter(match);
          if (!items.length) return null;
          const GIcon = g.icon;
          return (
            <fieldset key={g.title}>
              {groups.length > 1 && (
                <legend className="mb-2 flex items-center gap-1.5 text-[14px] font-bold text-[#344054]">{GIcon && <GIcon className="size-4 text-brand" />} {g.title}</legend>
              )}
              <div className="space-y-1.5">
                {items.map((i) => <Option key={i} label={i} on={has(i)} onClick={() => toggle(i)} />)}
              </div>
            </fieldset>
          );
        })}
        {extras.filter(match).length > 0 && (
          <fieldset>
            <legend className="mb-2 text-[14px] font-bold text-[#344054]">Your additions</legend>
            <div className="space-y-1.5">
              {extras.filter(match).map((i) => <Option key={i} label={i} on onClick={() => toggle(i)} removable />)}
            </div>
          </fieldset>
        )}
      </div>
      {q && groups.every((g) => !g.items.some(match)) && !extras.some(match) && (
        <p className="mt-4 text-sm text-[#667085]">Nothing matches “{q}”. Add it as your own below.</p>
      )}

      {!customFirst && customBox}
      {(note || error) && <p className="mt-2 text-xs font-semibold text-[#d02228]" role="alert">{note || error}</p>}
    </section>
  );
}

function Option({ label, on, onClick, removable }: { label: string; on: boolean; onClick: () => void; removable?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition",
        on ? "border-[#9fd9cf] bg-[#ecfdf3] font-semibold text-[#101828]" : "border-[#e2e8f0] bg-white text-[#344054] hover:border-[#b9dcd5]",
      )}
    >
      <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border transition", on ? "border-brand bg-brand text-white" : "border-[#d0d5dd] bg-white")}>
        {on && <Check className="size-3.5" />}
      </span>
      <span className="min-w-0 flex-1">{label}</span>
      {removable && <X className="size-3.5 text-[#98a2b3]" aria-label="Remove" />}
    </button>
  );
}
