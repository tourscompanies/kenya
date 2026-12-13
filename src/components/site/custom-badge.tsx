import { Award, Crown, Flame, Gem, Heart, Leaf, Map, Medal, Mountain, ShieldCheck, Sparkles, Star, Sun, ThumbsUp, Users, Zap, type LucideIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

// Preserve staff-selected hue while deriving a readable foreground and soft surface.
function badgePalette(value: string) {
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : "#0D9482";
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (target: number, weight: number) => rgb.map(c => Math.round(c * weight + target * (1 - weight)));
  const css = (channels: number[]) => `rgb(${channels.join(", ")})`;
  const lum = (channels: number[]) => channels.map(c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const bg = mix(255, 0.10);
  const iconBg = mix(255, 0.18);
  let weight = 1;
  while (weight > 0.05 && (lum(iconBg) + 0.05) / (lum(mix(0, weight)) + 0.05) < 4.5) weight -= 0.05;
  return { foreground: css(mix(0, weight)), background: css(bg), iconBackground: css(iconBg), border: css(mix(255, 0.35)) };
}

export const BADGE_ICONS: Record<string, LucideIcon> = {
  award: Award, star: Star, leaf: Leaf, users: Users, map: Map, zap: Zap, heart: Heart, shield: ShieldCheck,
  gem: Gem, crown: Crown, flame: Flame, "thumbs-up": ThumbsUp, mountain: Mountain, sparkles: Sparkles, medal: Medal, sun: Sun,
};

export type SiteBadge = { slug: string; name: string; description: string | null; icon: string; color: string };

/** A badge chip awarded by staff. Hover or focus shows what it means (pure CSS tooltip, server-safe). */
export function CustomBadge({ b, size = "sm", className }: { b: SiteBadge; size?: "sm" | "md"; className?: string }) {
  const Icon = BADGE_ICONS[b.icon] ?? Award;
  const palette = badgePalette(b.color);
  return (
    <span tabIndex={b.description ? 0 : undefined} className={cn("group/cb relative inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border font-semibold leading-tight shadow-[0_1px_2px_#00000006] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2", b.description && "cursor-help", size === "md" ? "py-1 pl-1 pr-2.5 text-xs" : "py-0.5 pl-0.5 pr-2 text-[11px]", className)} style={{ backgroundColor: palette.background, borderColor: palette.border, color: palette.foreground }} aria-label={`${b.name}${b.description ? `: ${b.description}` : ""}`}>
      <span className={cn("grid shrink-0 place-items-center rounded-full", size === "md" ? "size-5" : "size-[18px]")} style={{ backgroundColor: palette.iconBackground }}><Icon className={size === "md" ? "size-3.5" : "size-3"} aria-hidden /></span><span className="min-w-0 break-words [overflow-wrap:anywhere]">{b.name}</span>
      {b.description && (
        <span role="tooltip" className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-50 w-max max-w-[min(220px,80vw)] -translate-x-1/2 scale-95 rounded-lg bg-[#14231a] px-3 py-2 text-left text-[11px] font-medium normal-case leading-snug text-white opacity-0 shadow-lg transition duration-150 group-hover/cb:scale-100 group-hover/cb:opacity-100 group-focus/cb:scale-100 group-focus/cb:opacity-100">
          {b.description}
          <span className="absolute left-1/2 top-full -translate-x-1/2 border-[5px] border-transparent border-t-[#14231a]" />
        </span>
      )}
    </span>
  );
}
