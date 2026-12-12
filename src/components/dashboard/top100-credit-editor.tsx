"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { editTop100Credit } from "@/app/actions/top100-credit";

export function Top100CreditEditor({ id, amount }: { id: string; amount: number }) {
  const [open,setOpen] = useState(false);
  const [value,setValue] = useState(String(amount));
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const router = useRouter();
  async function save() {
    const next = Number(value);
    if (busy || !Number.isInteger(next) || next < 100 || next > 10000000) return;
    setBusy(true); setMessage("");
    try {
      const result = await editTop100Credit({ id, amount: next, expected: amount });
      setMessage(result.message);
      if (result.ok) { setOpen(false); router.refresh(); }
    } catch { setMessage("Save failed. Please retry."); }
    finally { setBusy(false); }
  }
  return <div className="mt-2 max-w-xs">
    {!open ? <button type="button" onClick={() => { setValue(String(amount)); setOpen(true); setMessage(""); }} className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-bold text-brand">Edit ranking credit</button> : <div className="flex flex-wrap items-center gap-1.5">
      <label className="flex items-center gap-1 text-xs font-semibold">KSh <input aria-label="Ranking credit in Kenyan shillings" type="number" min={100} max={10000000} step={1} value={value} onChange={e => setValue(e.target.value)} disabled={busy} className="h-9 w-28 rounded-md border border-line px-2 text-sm" /></label>
      <button type="button" disabled={busy || !Number.isInteger(Number(value)) || Number(value)<100 || Number(value)>10000000} onClick={save} className="rounded-md bg-brand px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
      <button type="button" disabled={busy} onClick={() => setOpen(false)} className="px-2 py-1 text-xs font-semibold text-muted">Cancel</button>
    </div>}
    {message && <p role="status" className="mt-1 text-xs font-medium text-muted">{message}</p>}
  </div>;
}
