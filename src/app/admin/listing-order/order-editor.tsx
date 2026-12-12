"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveDisplayOrder } from "@/app/actions/display-order";

export type OrderCompany = { id: string; name: string; slug: string; logo_url: string | null };
export function OrderEditor({ kind, board, candidates, initialIds, automaticIds, hasSaved }: { kind: "featured" | "top100"; board: string; candidates: OrderCompany[]; initialIds: string[]; automaticIds: string[]; hasSaved: boolean }) {
  const [ids, setIds] = useState(initialIds);
  const [saved, setSaved] = useState(hasSaved);
  const [baseline, setBaseline] = useState(initialIds);
  const [drag, setDrag] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const router = useRouter();
  const names = new Map(candidates.map((c) => [c.id, c.name]));
  const available = candidates.filter((c) => !ids.includes(c.id) && c.name.toLowerCase().includes(search.toLowerCase().trim())).slice(0, 60);
  const changed = ids.join(",") !== baseline.join(",");
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= ids.length || from === to || busy) return;
    setIds((prev) => { const next = [...prev]; const [id] = next.splice(from, 1); next.splice(to, 0, id); return next; });
  }
  async function persist(reset = false) {
    if (busy) return;
    if (reset && !window.confirm("Restore the automatic order for this board?")) return;
    setBusy(true); setNotice(null);
    try {
      const result = await saveDisplayOrder({ kind, board, ids: reset ? [] : ids });
      setNotice(result);
      if (result.ok) {
        if (reset) { setIds(automaticIds); setBaseline(automaticIds); setSaved(false); }
        else { setBaseline([...ids]); setSaved(ids.length > 0); }
        router.refresh();
      }
    } catch { setNotice({ ok: false, message: "Save failed. Your arrangement is still here; try again." }); }
    finally { setBusy(false); }
  }
  const btn = "rounded-lg border border-line px-3 py-2 text-sm font-bold disabled:opacity-40";
  return <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
    <div className="min-w-0 rounded-xl bg-white p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-extrabold">Display order · {ids.length}/100</h2><p className="text-xs text-muted">{saved ? "Custom order saved" : "Automatic order"}{changed ? " · Unsaved changes" : ""}</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} disabled={busy || !changed} onClick={() => setIds(baseline)}>Undo changes</button>
          <button type="button" className={btn} disabled={busy || !saved} onClick={() => persist(true)}>Reset automatic</button>
          <button type="button" disabled={busy || (!changed && saved) || (!ids.length && !saved)} className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={() => persist()}>{busy ? "Saving…" : "Save order"}</button>
        </div>
      </div>
      {notice && <p role={notice.ok ? "status" : "alert"} className={notice.ok ? "mb-3 rounded-lg bg-brand-mint p-3 text-sm text-brand" : "mb-3 rounded-lg bg-accent-soft p-3 text-sm text-accent"}>{notice.message}</p>}
      <p className="mb-3 text-xs text-muted">{kind === "featured" ? "Add any approved company to this board, even without a paid plan. Saved companies appear first; other eligible businesses fill remaining public slots. Homepage shows the first 8." : "This is a public, clearly labelled editorial order. Paid rankings, confirmed bids and sponsored placements are not changed."}</p>
      <ol className="space-y-2">
        {ids.map((id, i) => <li key={id} draggable={!busy} onDragStart={(e) => { setDrag(id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); }} onDragEnd={() => setDrag(null)} onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }} onDrop={(e) => { e.preventDefault(); const from = drag ?? e.dataTransfer.getData("text/plain"); move(ids.indexOf(from), i); setDrag(null); }} className={"flex min-w-0 items-center gap-2 rounded-lg border border-line p-2.5 " + (drag === id ? "opacity-50" : "")}>
          <span title="Drag to reorder" className="cursor-grab select-none px-1 text-lg text-muted" aria-hidden="true">⠿</span>
          <span className="w-8 shrink-0 text-center text-xs font-bold text-brand">#{i + 1}</span>
          <span className="min-w-0 flex-1 break-words text-sm font-semibold">{names.get(id) ?? "Company"}</span>
          <button type="button" aria-label={"Move " + names.get(id) + " up"} disabled={busy || i === 0} className={btn} onClick={() => move(i, i - 1)}>↑</button>
          <button type="button" aria-label={"Move " + names.get(id) + " down"} disabled={busy || i === ids.length - 1} className={btn} onClick={() => move(i, i + 1)}>↓</button>
          <button type="button" aria-label={"Remove " + names.get(id)} disabled={busy} className={btn} onClick={() => setIds((prev) => prev.filter((x) => x !== id))}>×</button>
        </li>)}
      </ol>
      {!ids.length && <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">Add companies from the available list to start arranging.</p>}
    </div>
    <aside className="min-w-0 rounded-xl bg-white p-4">
      <h2 className="font-extrabold">Available companies</h2>
      <p className="mt-1 text-xs text-muted">Search and add approved businesses matching this board.</p>
      <input aria-label="Search companies" className="my-3 h-10 w-full rounded-lg border border-line px-3 text-sm" placeholder="Search by company name" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="max-h-[600px] space-y-2 overflow-auto">
        {available.map((c) => <div key={c.id} className="flex items-center gap-2 border-b border-line py-2"><span className="min-w-0 flex-1 break-words text-sm">{c.name}</span><button type="button" className={btn} disabled={busy || ids.length >= 100} onClick={() => setIds((prev) => prev.length >= 100 || prev.includes(c.id) ? prev : [...prev, c.id])}>Add</button></div>)}
        {!available.length && <p className="text-sm text-muted">No matching companies.</p>}
      </div>
    </aside>
  </section>;
}
