"use client";
import { useState } from "react";
import Papa from "papaparse";
import { FileUp, Loader2 } from "lucide-react";
import { copyImportedPhotos, importContactBatch, revalidateAfterImport, type ContactRow } from "@/app/actions/import";

const pick = (r: Record<string, string>, ...keys: string[]) => keys.map((k) => (r[k] ?? "").trim()).find(Boolean) ?? "";
const SOCIAL = ["facebook", "instagram", "linkedin", "youtube", "x"];
const junk = /(facebook\.com\/(p\/?|sharer.*|profile\.php)?$|twitter\.com\/(intent|share|home)|instagram\.com\/?$)/;

/** Turn one CSV row (our export format, or simple columns) into what the database function expects. */
function toRow(r: Record<string, string>): ContactRow | null {
  const listing_id = pick(r, "listing_id");
  const slug = pick(r, "slug");
  if (!listing_id && !slug) return null;
  let cover = pick(r, "cover_url", "cover_image_candidate_url");
  let cover_source = cover ? "Business website" : "";
  if (!cover && pick(r, "image_file_url")) { cover = pick(r, "image_file_url"); cover_source = pick(r, "image_credit") || "Wikimedia Commons"; }
  const g = pick(r, "image_candidate_url");
  if (!cover && /googleusercontent\.com/.test(g)) { cover = g; cover_source = "Google Maps"; }
  const socials: Record<string, string> = {};
  for (const s of SOCIAL) { const v = pick(r, `business_${s}`, s); if (/^https?:\/\//.test(v) && !junk.test(v)) socials[s] = v; }
  return {
    listing_id, slug, phone: pick(r, "phone"), email: pick(r, "email"), website: pick(r, "website"), address: pick(r, "address"),
    lat: pick(r, "latitude", "lat"), lng: pick(r, "longitude", "lng"), cover, cover_source, socials,
  };
}

export function ContactImporter() {
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [totals, setTotals] = useState<{ rows: number; changed: number; not_found: number } | null>(null);

  async function run(file: File) {
    setBusy(true); setLog([]); setTotals(null);
    const parsed = await new Promise<Record<string, string>[]>((resolve, reject) =>
      Papa.parse<Record<string, string>>(file, { header: true, skipEmptyLines: true, complete: (r) => resolve(r.data), error: reject }));
    const rows = parsed.map(toRow).filter((x): x is ContactRow => !!x);
    const sum = { rows: 0, changed: 0, not_found: 0 };
    for (let i = 0; i < rows.length; i += 200) {
      const res = await importContactBatch(rows.slice(i, i + 200));
      if ("error" in res && res.error) { setLog((l) => [...l, `Rows ${i + 1}–${i + 200}: ${res.error}`]); break; }
      if (res.result) { sum.rows += res.result.rows; sum.changed += res.result.changed; sum.not_found += res.result.not_found; }
      setLog((l) => [...l, `Rows ${i + 1}–${Math.min(i + 200, rows.length)} done`]);
    }
    await revalidateAfterImport();
    setTotals(sum); setBusy(false);
  }

  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line bg-[#fafbf9] p-8 text-center hover:border-brand">
        {busy ? <Loader2 className="size-7 animate-spin text-brand" /> : <FileUp className="size-7 text-brand" />}
        <span className="font-bold">{busy ? "Importing…" : "Choose a CSV file"}</span>
        <span className="text-xs text-muted">Matched by listing_id (or slug). Columns used: phone, email, website, address, latitude, longitude, cover/image columns and business_facebook / instagram / linkedin / youtube / x.</span>
        <input type="file" accept=".csv,text/csv" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void run(f); }} />
      </label>
      {log.length > 0 && <ul className="max-h-40 overflow-auto rounded-lg bg-[#f2f5f0] p-3 text-xs text-muted">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>}
      {totals && (
        <p className="rounded-lg bg-brand-mint p-3 text-sm text-brand-deep" role="status">
          Done: {totals.rows} rows read, <strong>{totals.changed}</strong> listings updated, {totals.not_found} not found.
        </p>
      )}
    </div>
  );
}

/** Copies imported cover photos into our storage in small batches, showing progress. */
export function PhotoCopier() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function run() {
    setBusy(true);
    let copied = 0, failed = 0;
    let reason = "";
    for (let i = 0; i < 60; i++) {
      const r = await copyImportedPhotos(i === 0);
      if (r.error) { setMsg(r.error); break; }
      copied += r.copied; failed += r.failed;
      if (r.lastError) reason = r.lastError;
      setMsg(`Copied ${copied} photos${failed ? `, ${failed} could not be downloaded (${reason})` : ""}. ${r.remaining} left…`);
      if (i === 0 && r.copied === 0 && r.failed > 0) { setMsg(`Stopped: none of the first ${r.failed} photos could be saved. Reason: ${reason}`); break; }
      if (r.remaining === 0 || r.copied + r.failed === 0) { setMsg(`Done: ${copied} photos and logos saved to our storage${failed ? `, ${failed} could not be downloaded (last reason: ${reason}; their original links are kept)` : ""}.`); break; }
    }
    setBusy(false);
  }
  return (
    <div className="space-y-3">
      <button type="button" onClick={run} disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-bold text-white disabled:opacity-60">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />} {busy ? "Saving photos and logos…" : "Save imported photos and logos to our storage"}
      </button>
      {msg && <p className="text-sm text-muted" role="status">{msg}</p>}
    </div>
  );
}
