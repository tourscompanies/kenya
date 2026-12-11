import { cn } from "@/lib/utils";

/** Gradient backgrounds for listings without a photo. Picked from the name, so a listing always gets the same one. */
const GRADIENTS = [
  "linear-gradient(135deg,#0f3b5f 0%,#2a8a9a 100%)", // deep blue to teal
  "linear-gradient(135deg,#ff7a45 0%,#ffb27a 100%)", // orange
  "linear-gradient(135deg,#0b7b6c 0%,#22a35a 100%)", // brand green
  "linear-gradient(135deg,#8f1a20 0%,#e0484f 100%)", // brand red
  "linear-gradient(135deg,#3b2a78 0%,#7b61d1 100%)", // purple
  "linear-gradient(135deg,#9a6400 0%,#f0b429 100%)", // gold
  "linear-gradient(135deg,#123c2b 0%,#5c8f4e 100%)", // forest
  "linear-gradient(135deg,#7a2e5c 0%,#d86a9c 100%)", // plum
  "linear-gradient(135deg,#1d4e89 0%,#4f9ce0 100%)", // sky
  "linear-gradient(135deg,#5a3d22 0%,#c08a52 100%)", // savanna brown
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
