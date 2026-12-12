import { cn } from "@/lib/utils";

/** Blue "Verified business" tick. Hover or focus shows what it means. Server-safe (pure CSS tooltip). */
export function VerifiedTick({ size = 18, className, until }: { size?: number; className?: string; until?: string | null }) {
  const id = "vt";
  return (
    <span tabIndex={0} className={cn("group/vt relative inline-flex shrink-0 cursor-help align-middle outline-none", className)} aria-label="Verified business">
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <defs>
          <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d8fe6" /><stop offset="1" stopColor="#5aaef5" /></linearGradient>
        </defs>
        <path fill={`url(#${id}-g)`} d="M12 1.6l2.2 1.7 2.8-.3 1.1 2.6 2.6 1.1-.3 2.8 1.7 2.2-1.7 2.2.3 2.8-2.6 1.1-1.1 2.6-2.8-.3L12 22.4l-2.2-1.7-2.8.3-1.1-2.6-2.6-1.1.3-2.8L1.9 12l1.7-2.2-.3-2.8 2.6-1.1 1.1-2.6 2.8.3z" />
        <path d="M7.6 12.3l3 3 5.8-6.2" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span role="tooltip" className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-50 w-max max-w-[min(220px,70vw)] -translate-x-1/2 scale-95 rounded-lg bg-[#14231a] px-3 py-2 text-left text-[11px] font-medium leading-snug text-white opacity-0 shadow-lg transition duration-150 group-hover/vt:scale-100 group-hover/vt:opacity-100 group-focus/vt:scale-100 group-focus/vt:opacity-100">
        <strong className="flex items-center gap-1 text-[12px] font-bold text-[#7cc3ff]">Verified</strong>
        Business documents checked by Tour Companies Kenya{until ? ` · valid to ${until}` : ""}.
        <span className="absolute left-1/2 top-full -translate-x-1/2 border-[5px] border-transparent border-t-[#14231a]" />
      </span>
    </span>
  );
}

/** Paid plan chip (Gold / Platinum / Lifetime members). */
export function PlanBadge({ level, className }: { level: number; className?: string }) {
  if (level < 1) return null;
  const name = level >= 4 ? "Enterprise" : level === 3 ? "Platinum" : level === 2 ? "Gold" : "Standard";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide", level >= 3 ? "bg-[#14231a] text-[#f4d27a]" : level === 2 ? "bg-[linear-gradient(135deg,#ffd76a,#f4b400)] text-[#3d2600]" : "bg-[#eef2ec] text-[#46564d]", className)}>
      ★ {name}
    </span>
  );
}
