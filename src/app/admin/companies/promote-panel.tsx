"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Award, Crown, Loader2, Trophy, X } from "@/lib/icons";
import { applyCompanyOp } from "@/app/actions/admin";
import { Top100CreditEditor } from "@/components/dashboard/top100-credit-editor";
import { VerifiedTick } from "@/components/site/verified-tick";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  can: { feature: boolean; badges: boolean; verify: boolean };
  plan: number;
  verifiedUntil: string | null;
  places: { board: string; label: string; complimentary: boolean }[];
  credits: { id: string; amount: number; board: string }[];
  badges: { id: string; name: string; color: string; has: boolean }[];
  boards: [string, string][];
};

const PLANS: [string, string][] = [["gold:1", "Gold · 1 month"], ["gold:12", "Gold · 12 months"], ["platinum:1", "Platinum · 1 month"], ["platinum:6", "Platinum · 6 months"], ["platinum:12", "Platinum · 12 months"], ["standard:12", "Standard · 12 months"], ["enterprise:1", "Enterprise · 1 month"], ["enterprise:6", "Enterprise · 6 months"], ["enterprise:12", "Enterprise · 12 months"]];

/** Promote one company: free plan, Top 100 place, blue tick and badges. Same benefits as paid. */
export function PromotePanel(p: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [plan, setPlan] = useState("platinum:12");
  const [board, setBoard] = useState("overall");
  const run = (op: string) => start(async () => { const r = await applyCompanyOp([p.id], op); setMsg(r.message ?? null); router.refresh(); });
  const sel = "h-9 min-w-0 flex-1 rounded-lg border border-line bg-white px-2.5 text-sm";
  const btn = "h-9 shrink-0 rounded-lg bg-brand px-3 text-sm font-bold text-white disabled:opacity-50";
  return (
    <section className="mb-5 rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-extrabold">Promotion &amp; badges</h2>
        {pending ? <Loader2 className="size-4 animate-spin text-brand" /> : msg && <p role="status" className="text-sm font-semibold text-brand">{msg}</p>}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {p.can.feature && (
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Crown className="size-4 text-[#e0a100]" /> Featured plan <span className="font-normal text-muted">· now {PLAN_LEVEL_NAMES[Math.min(4, p.plan)]}</span></p>
            <div className="flex gap-2">
              <select value={plan} onChange={(e) => setPlan(e.target.value)} className={sel} aria-label="Plan">{PLANS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <button disabled={pending} onClick={() => run(`plan:${plan}`)} className={btn}>Give free</button>
              <button disabled={pending} onClick={() => run("unplan")} className="h-9 shrink-0 rounded-lg border border-line px-3 text-sm font-bold">Remove</button>
            </div>
            <p className="mt-1 text-xs text-muted">Gold, Platinum and Enterprise get plan badges, featured eligibility and higher directory ranking. “Remove” only cancels free plans.</p>
          </div>
        )}
        {p.can.feature && (
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Trophy className="size-4 text-[#e0a100]" /> Top 100</p>
            <div className="flex gap-2">
              <select value={board} onChange={(e) => setBoard(e.target.value)} className={sel} aria-label="Board">{p.boards.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              <button disabled={pending} onClick={() => run(`top100:${board}`)} className={btn}>Put at #1</button>
            </div>
            {p.credits.map(c => <div key={`${c.id}-${c.amount}`} className="mt-3 rounded-lg border border-line p-3"><p className="text-xs font-bold">{c.board} · KSh {c.amount.toLocaleString("en-KE")} ranking credit</p><Top100CreditEditor id={c.id} amount={c.amount} /></div>)}
            {p.places.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {p.places.map((x) => (
                  <li key={x.board} className="flex items-center gap-1 rounded-full bg-[#fff6dc] px-2.5 py-1 text-xs font-bold text-[#7a4a00]">
                    {x.label}{x.complimentary && " (free)"}
                    {x.complimentary && <button onClick={() => run(`untop:${x.board}`)} aria-label={`Remove from ${x.label}`} className="rounded-full hover:bg-white"><X className="size-3.5" /></button>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {p.can.verify && (
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><VerifiedTick size={16} /> Verified blue tick <span className="font-normal text-muted">· {p.verifiedUntil && new Date(p.verifiedUntil) > new Date() ? `valid to ${p.verifiedUntil.slice(0, 10)}` : "not verified"}</span></p>
            <div className="flex gap-2">
              <button disabled={pending} onClick={() => run("tick")} className={btn}>Give for 12 months</button>
              <button disabled={pending} onClick={() => run("untick")} className="h-9 rounded-lg border border-line px-3 text-sm font-bold">Remove</button>
            </div>
          </div>
        )}
        {p.can.badges && (
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Award className="size-4 text-brand" /> Badges <span className="font-normal text-muted">· click to award or remove</span></p>
            <div className="flex flex-wrap gap-1.5">
              {p.badges.map((b) => (
                <button
                  key={b.id}
                  disabled={pending}
                  onClick={() => run(`${b.has ? "unbadge" : "badge"}:${b.id}`)}
                  aria-pressed={b.has}
                  className={cn("rounded-full border px-3 py-1 text-xs font-bold transition", b.has ? "border-transparent text-white" : "border-line bg-white text-muted hover:text-ink")}
                  style={b.has ? { background: b.color } : undefined}
                >
                  {b.has ? "✓ " : "+ "}{b.name}
                </button>
              ))}
              {!p.badges.length && <span className="text-xs text-muted">No badges yet. Create them under Badges.</span>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
