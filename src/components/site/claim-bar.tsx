"use client";
import { boardPath } from "@/lib/board-url";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Building2, ChevronDown, Loader2, Minus, Plus, Search, Trophy } from "@/lib/icons";
import { findBusinesses, placeBid, type BusinessHit } from "@/app/actions/bids";
import { cn, formatKes } from "@/lib/utils";
import { RANK_CLAIM_INCREMENT, MAX_RANK_BID } from "@/lib/rank-claim";

type Option = { value: string; label: string };
type Props = {
  board: string; boardLabel: string; targetPlace: number; suggested: number; myTotal: number; today: boolean;
  signedIn: boolean; myCompany: { id: string; name: string; slug: string; status: string } | null;
  categoryOptions: Option[]; countyOptions: Option[];
};

/** outbid-style claim box: amount with −/+, your business, the board, and Claim rank. */
export function ClaimBar(p: Props) {
  const router = useRouter();
  const [amount, setAmount] = useState(p.suggested);
  const [state, action, pending] = useActionState(placeBid, undefined);
  const [q, setQ] = useState(p.myCompany?.name ?? "");
  const [hits, setHits] = useState<BusinessHit[]>([]);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<BusinessHit | null>(p.myCompany ? { id: p.myCompany.id, name: p.myCompany.name, slug: p.myCompany.slug, place: null, category: null, mine: true, claimed: true } : null);
  const [searching, startSearch] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const step = RANK_CLAIM_INCREMENT;
  const [scope, slug] = p.board ? p.board.split(":") : ["overall", ""];

  useEffect(() => {
    if (!open || q.trim().length < 2 || picked?.name === q) return;
    const t = setTimeout(() => startSearch(async () => setHits(await findBusinesses(q))), 250);
    return () => clearTimeout(t);
  }, [q, open, picked]);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, []);

  const ready = p.signedIn && picked?.mine && p.myCompany?.status === "approved" && amount >= p.suggested && amount <= MAX_RANK_BID;

  return (
    <form action={action} id="claim" className="mx-auto max-w-[980px] scroll-mt-40">
      <input type="hidden" name="scope" value={scope} />
      <input type="hidden" name="scopeSlug" value={slug ?? ""} />
      <input type="hidden" name="amount" value={amount} />
      <input type="hidden" name="targetPlace" value={p.targetPlace} />
      <input type="hidden" name="period" value={p.today ? "today" : "all"} />

      <h2 className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-[clamp(30px,4.6vw,58px)] font-extrabold tracking-[-0.04em] text-[#14231a]">
        Claim #{p.targetPlace} for
        <span className="flex items-center gap-2">
          <button type="button" onClick={() => setAmount((a) => Math.max(p.suggested, a - step))} className="grid size-9 place-items-center rounded-full bg-accent-soft text-accent transition hover:bg-accent hover:text-white" aria-label="Lower amount"><Minus className="size-4" /></button>
          <span className="flex items-baseline text-accent">
            <span className="mr-1 text-[0.55em]">KSh</span>
            <input
              type="number" min={p.suggested} max={MAX_RANK_BID} step={1} value={amount}
              onChange={(e) => setAmount(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
              className="w-[5.2ch] bg-transparent text-accent outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              style={{ width: `${Math.max(3, String(amount).length) + 0.6}ch` }}
              aria-label="Bid amount in shillings"
            />
          </span>
          <button type="button" onClick={() => setAmount((a) => Math.min(MAX_RANK_BID, a + step))} className="grid size-9 place-items-center rounded-full bg-accent-soft text-accent transition hover:bg-accent hover:text-white" aria-label="Raise amount"><Plus className="size-4" /></button>
        </span>
      </h2>
      <p className="mt-2 text-center text-sm text-muted">on the <strong className="text-ink">{p.boardLabel}</strong>{p.myTotal > 0 ? ` · you already have ${formatKes(p.myTotal)} here, your total would be ${formatKes(p.myTotal + amount)}` : ""}</p>

      <div className="mt-6 grid gap-3 md:grid-cols-[1.5fr_1fr_auto]">
        <div ref={box} className="relative">
          <label className="flex h-14 items-center gap-3 rounded-2xl border border-[#e4e2da] bg-white px-4 shadow-[0_6px_20px_-14px_#0b2a1c55] focus-within:border-brand">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f1efe8] text-muted"><Building2 className="size-4" /></span>
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setPicked(null); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder="Your hotel, company or agency"
              className="w-full bg-transparent text-[15px] outline-none placeholder:text-[#8b8f86]"
              aria-label="Your hotel, company or agency"
              autoComplete="off"
            />
            {searching ? <Loader2 className="size-4 animate-spin text-muted" /> : picked?.mine ? <span className="flex items-center gap-1 rounded-full bg-brand-mint px-2 py-0.5 text-[11px] font-bold text-brand"><BadgeCheck className="size-3.5" /> Yours</span> : <Search className="size-4 text-muted" />}
          </label>
          {open && q.trim().length >= 2 && !picked && (
            <ul className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-auto rounded-2xl border border-line bg-white p-1.5 shadow-xl" role="listbox">
              {hits.length ? hits.map((h) => (
                <li key={h.id}>
                  <button type="button" onClick={() => { setPicked(h); setQ(h.name); setOpen(false); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-brand-mint">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e3f4f1] text-sm font-bold text-brand">{h.name.slice(0, 1)}</span>
                    <span className="min-w-0 flex-1"><strong className="block truncate text-sm">{h.name}</strong><span className="text-xs text-muted">{[h.category, h.place].filter(Boolean).join(" · ")}</span></span>
                    {h.mine ? <span className="text-[11px] font-bold text-brand">Yours</span> : !h.claimed ? <span className="text-[11px] font-bold text-accent">Unclaimed</span> : null}
                  </button>
                </li>
              )) : !searching && (
                <li className="px-3 py-3 text-sm text-muted">No listed business by that name. <Link href="/get-listed" className="font-bold text-brand underline">List it free</Link> first.</li>
              )}
            </ul>
          )}
        </div>

        <label className="relative flex h-14 items-center gap-2 rounded-2xl border border-[#e4e2da] bg-white px-4 shadow-[0_6px_20px_-14px_#0b2a1c55]">
          <Trophy className="size-4 shrink-0 text-[#f4b400]" />
          <select value={p.board} onChange={(e) => router.push(boardPath(e.target.value, undefined, "claim"), { scroll: false })} className="w-full appearance-none bg-transparent pr-6 text-[15px] outline-none" aria-label="Board">
            <option value="">Whole website (overall)</option>
            <optgroup label="Category boards">{p.categoryOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
            <optgroup label="County pages">{p.countyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 size-4 text-muted" />
        </label>

        {p.signedIn ? (
          <button disabled={!ready || pending} className="h-14 rounded-2xl bg-accent px-7 text-[15px] font-bold text-white shadow-[0_10px_24px_-12px_#ef4300] transition hover:bg-[#d23b00] disabled:bg-[#fbd1bd] disabled:shadow-none">{pending ? "Sending…" : "Claim rank"}</button>
        ) : (
          <Link href="/login?next=/top-100-companies%23claim" className="flex h-14 items-center justify-center rounded-2xl bg-accent px-7 text-[15px] font-bold text-white hover:bg-[#d23b00]">Claim rank</Link>
        )}
      </div>

      <div className="mt-3 min-h-5 text-center text-sm">
        {state?.message ? (
          <p className={cn("inline-block rounded-xl px-4 py-2", state.ok ? "bg-brand-mint text-brand-deep" : "bg-accent-soft text-[#b83300]")} role="status">{state.message}</p>
        ) : !p.signedIn ? (
          <p className="text-muted">Sign in with your business account to claim a rank. Not listed yet? <Link href="/get-listed" className="font-bold text-brand underline">List your business free</Link>.</p>
        ) : picked && !picked.mine ? (
          <p className="text-muted">You can only bid for a business you manage. {!picked.claimed ? <Link href={`/claim/${picked.slug}`} className="font-bold text-brand underline">Claim {picked.name} first</Link> : "This listing is managed by another account."}</p>
        ) : p.myCompany && p.myCompany.status !== "approved" ? (
          <p className="text-muted">Your business is waiting for approval. You can bid once it’s live.</p>
        ) : !p.myCompany ? (
          <p className="text-muted">Your account doesn’t manage a business yet. <Link href="/get-listed" className="font-bold text-brand underline">List one free</Link> or claim yours.</p>
        ) : (
          <p className="text-muted">Bids go live once payment is confirmed. Positions may change before confirmation.</p>
        )}
      </div>
    </form>
  );
}
