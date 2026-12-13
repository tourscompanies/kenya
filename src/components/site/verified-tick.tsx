import { cn } from "@/lib/utils";
import { Crown, Gem, Medal, Star } from "@/lib/icons";

/** Blue "Verified business" tick. Hover or focus shows Verified. Server-safe (pure CSS tooltip). */
export function VerifiedTick({ size = 18, className }: { size?: number; className?: string; until?: string | null }) {
  
  return (
    <span tabIndex={0} className={cn("group/vt relative inline-flex shrink-0 cursor-help align-middle rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d8fe6]", className)} aria-label="Verified business">
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <path fill="#1679c6" d="M12 1.6l2.2 1.7 2.8-.3 1.1 2.6 2.6 1.1-.3 2.8 1.7 2.2-1.7 2.2.3 2.8-2.6 1.1-1.1 2.6-2.8-.3L12 22.4l-2.2-1.7-2.8.3-1.1-2.6-2.6-1.1.3-2.8L1.9 12l1.7-2.2-.3-2.8 2.6-1.1 1.1-2.6 2.8.3z" />
        <path d="M7.6 12.3l3 3 5.8-6.2" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span role="tooltip" className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-50 w-max -translate-x-1/2 scale-95 rounded-lg bg-[#14231a] px-2.5 py-1.5 text-center text-xs font-semibold leading-snug text-white opacity-0 shadow-lg transition duration-150 group-hover/vt:scale-100 group-hover/vt:opacity-100 group-focus/vt:scale-100 group-focus/vt:opacity-100">
        Verified business
        <span className="absolute left-1/2 top-full -translate-x-1/2 border-[5px] border-transparent border-t-[#14231a]" />
      </span>
    </span>
  );
}

/** Paid membership. Distinct from independent verification and staff-awarded achievements. */
export function PlanBadge({ level, className }: { level: number; className?: string }) {
  if (level < 1) return null;
  const tier = level >= 4
    ? { name: "Enterprise", Icon: Crown, style: "border-[#127e71] bg-[linear-gradient(135deg,#075e53,#086d61)] text-[#f4fffc]", icon: "bg-white/15 text-[#e9fffa]" }
    : level === 3
      ? { name: "Platinum", Icon: Gem, style: "border-[#54646e] bg-[linear-gradient(125deg,#26343e,#43535f_50%,#26343e)] text-[#f1f7fa]", icon: "bg-white/15 text-[#e3f0f7]" }
      : level === 2
        ? { name: "Gold", Icon: Medal, style: "border-[#d5ad55] bg-[linear-gradient(125deg,#fff5ce,#f5d47f_52%,#ffedb8)] text-[#624000]", icon: "bg-[#8b5d12]/10 text-[#78500a]" }
        : { name: "Standard", Icon: Star, style: "border-[#b9dcd4] bg-[#e8f6f2] text-[#075e53]", icon: "bg-[#cce9e1] text-[#075e53]" };
  const { Icon } = tier;
  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5 text-[11px] font-bold leading-tight shadow-[inset_0_1px_0_#ffffff25,0_1px_2px_#0000000a]", tier.style, className)} aria-label={tier.name + " membership"} title={tier.name + " membership"}>
      <span className={cn("grid size-[18px] shrink-0 place-items-center rounded-full", tier.icon)}><Icon className="size-3" aria-hidden /></span>
      <span className="min-w-0 break-words">{tier.name}</span>
    </span>
  );
}
