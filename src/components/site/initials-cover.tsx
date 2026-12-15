import { cn } from "@/lib/utils";

/** Gradient backgrounds for listings without a photo. Picked from the name, so a listing always gets the same one. */
const GRADIENTS = [
  // Only brand shades: teal (primary) and orange (secondary).
  "linear-gradient(135deg,#053a34 0%,#0d9482 100%)", // deep teal to teal
  "linear-gradient(135deg,#086157 0%,#3bae9d 100%)", // teal to light teal
  "linear-gradient(135deg,#a82f00 0%,#ef4300 100%)", // deep orange to orange
  "linear-gradient(135deg,#d23b00 0%,#ff9c6c 100%)", // orange to peach
  "linear-gradient(135deg,#064a42 0%,#ef4300 130%)", // teal into orange
  "linear-gradient(135deg,#0b7b6c 0%,#74c8bb 100%)", // teal to mint
];

const SKIP = new Set(["the", "and", "of", "&", "-", "ltd", "limited", "co", "company"]);

/** "Savanna Trail Safaris" → "ST", "APA NAROK" → "AN", "Kiboko" → "KI". */
export function initials(name: string) {
  const words = name.replace(/[^\p{L}\p{N}\s&-]/gu, " ").split(/\s+/).filter(Boolean);
  const useful = words.filter((w) => !SKIP.has(w.toLowerCase()));
  const list = useful.length ? useful : words;
  if (!list.length) return "?";
  if (list.length === 1) return list[0].slice(0, 2).toUpperCase();
  return (list[0][0] + list[1][0]).toUpperCase();
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Fills its (relative) parent with a gradient and the listing's initials. */
export function InitialsCover({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const text = { sm: "text-2xl", md: "text-[64px]", lg: "text-[84px]", xl: "text-[clamp(84px,12vw,150px)]" }[size];
  return (
    <div className={cn("absolute inset-0 grid place-items-center overflow-hidden", className)} style={{ background: GRADIENTS[hash(name) % GRADIENTS.length] }} aria-hidden>
      <span className="pointer-events-none absolute -right-[12%] -top-[30%] aspect-square w-[60%] rounded-full bg-white/10" />
      <span className="pointer-events-none absolute -bottom-[35%] -left-[10%] aspect-square w-[55%] rounded-full bg-black/10" />
      <span className={cn("relative select-none font-bold leading-none tracking-[-0.03em] text-white/95 drop-shadow-[0_4px_18px_rgba(0,0,0,0.18)]", text)}>{initials(name)}</span>
    </div>
  );
}
