import { Award, Crown, Flame, Gem, Heart, Leaf, Map, Medal, Mountain, ShieldCheck, Sparkles, Star, Sun, ThumbsUp, Users, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const BADGE_ICONS: Record<string, LucideIcon> = {
  award: Award, star: Star, leaf: Leaf, users: Users, map: Map, zap: Zap, heart: Heart, shield: ShieldCheck,
  gem: Gem, crown: Crown, flame: Flame, "thumbs-up": ThumbsUp, mountain: Mountain, sparkles: Sparkles, medal: Medal, sun: Sun,
};

export type SiteBadge = { slug: string; name: string; description: string | null; icon: string; color: string };

/** A badge chip awarded by staff. Hover or focus shows what it means (pure CSS tooltip, server-safe). */
export function CustomBadge({ b, size = "sm", className }: { b: SiteBadge; size?: "sm" | "md"; className?: string }) {
  const Icon = BADGE_ICONS[b.icon] ?? Award;
  return (
    <span tabIndex={0} className={cn("group/cb relative inline-flex shrink-0 cursor-help items-center gap-1 rounded-full font-bold text-white outline-none", size === "md" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[10px]", className)} style={{ background: b.color }} aria-label={`${b.name}${b.description ? `: ${b.description}` : ""}`}>
      <Icon className={size === "md" ? "size-3.5" : "size-3"} aria-hidden /> {b.name}
      {b.description && (
        <span role="tooltip" className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-50 w-max max-w-[220px] -translate-x-1/2 scale-95 rounded-lg bg-[#14231a] px-3 py-2 text-left text-[11px] font-medium normal-case leading-snug text-white opacity-0 shadow-lg transition duration-150 group-hover/cb:scale-100 group-hover/cb:opacity-100 group-focus/cb:scale-100 group-focus/cb:opacity-100">
          {b.description}
          <span className="absolute left-1/2 top-full -translate-x-1/2 border-[5px] border-transparent border-t-[#14231a]" />
        </span>
      )}
    </span>
  );
}
