"use client";
import { useEffect, useState } from "react";
import { searchAssignableUsers } from "@/app/actions/admin";
import { Search, UserRound, Check, X } from "@/lib/icons";

type User = { id: string; full_name: string | null; email: string | null; role: string };

export function OwnerPicker() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<User | null>(null);
  const [rows, setRows] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (selected || query.trim().length < 2) { setRows([]); setLoading(false); setError(""); return; }
    let active = true;
    setLoading(true); setRows([]); setError("");
    const timer = window.setTimeout(async () => {
      try {
        const result = await searchAssignableUsers(query);
        if (active) { setRows(result.users); setError(result.error ?? ""); }
      } catch { if (active) setError("Could not search accounts. Try again."); }
      finally { if (active) setLoading(false); }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, selected]);
  const clear = () => { setSelected(null); setQuery(""); setOpen(false); };
  return (
    <div className="min-w-0">
      <label htmlFor="owner-search" className="block text-sm font-semibold">Registered user</label>
      <input type="hidden" name="targetId" value={selected?.id ?? ""} />
      {selected ? (
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-brand/30 bg-brand-mint/40 p-3">
          <Check className="size-5 shrink-0 text-brand" />
          <div className="min-w-0 flex-1"><p className="break-words text-sm font-bold">{selected.full_name || "Registered account"}</p><p className="break-all text-xs text-muted">{selected.email}</p></div>
          <button type="button" onClick={clear} className="grid size-10 shrink-0 place-items-center rounded-lg hover:bg-white" aria-label="Change selected account"><X className="size-5" /></button>
        </div>
      ) : (
        <div className="relative mt-2">
          <div className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-white px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/10">
            <Search className="size-5 shrink-0 text-muted" />
            <input id="owner-search" value={query} onFocus={() => setOpen(true)} onChange={e => { setQuery(e.target.value); setOpen(true); setRows([]); setLoading(e.target.value.trim().length >= 2); setError(""); }} onKeyDown={e => { if (e.key === "Escape") setOpen(false); if (e.key === "Enter") e.preventDefault(); }} type="search" autoComplete="off" maxLength={80} required className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" placeholder="Search by name or email…" />
          </div>
          {open && query.trim().length >= 2 && (
            <div className="mt-2 max-h-64 overflow-y-auto rounded-xl border border-line bg-white shadow-sm">
              <p className="px-3 py-2 text-xs text-muted" role="status">{loading ? "Searching registered accounts…" : error || (rows.length ? "Select the correct account" : "No eligible registered accounts found.")}</p>
              {rows.map(user => (
                <button key={user.id} type="button" onClick={() => { setSelected(user); setOpen(false); setRows([]); }} className="flex w-full items-center gap-3 border-t border-line px-3 py-3 text-left hover:bg-brand-mint/50 focus-visible:bg-brand-mint/50">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-mint text-brand"><UserRound className="size-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold">{user.full_name || "Registered account"}</span><span className="block break-all text-xs text-muted">{user.email}</span></span>
                  <span className="shrink-0 text-xs capitalize text-muted">{user.role}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <p className="mt-2 text-xs text-muted">Only registered non-staff accounts without an existing business are eligible. Select a result before assigning.</p>
    </div>
  );
}
