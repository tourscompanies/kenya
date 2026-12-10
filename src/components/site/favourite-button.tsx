"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Heart } from "lucide-react";
import { savedIds, toggleFavourite, type FavKind } from "@/app/actions/customer";
import { cn } from "@/lib/utils";

export function FavouriteButton({ kind, id, initial, className, label = false }: { kind: FavKind; id: string; initial?: boolean; className?: string; label?: boolean }) {
  const [saved, setSaved] = useState(!!initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const path = usePathname();
  // Pages are cached for everyone, so a signed-in visitor's saved state loads after render.
  useEffect(() => {
    if (initial !== undefined) return setSaved(initial);
    let live = true;
    savedIds(kind, [id]).then((ids) => live && setSaved(ids.includes(id))).catch(() => {});
    return () => { live = false; };
  }, [initial, kind, id]);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save"}
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        start(async () => {
          const r = await toggleFavourite(kind, id);
          if (!r.signedIn) return router.push(`/login?next=${encodeURIComponent(path)}`);
          setSaved(r.saved);
        });
      }}
      className={cn("inline-flex items-center gap-1.5 rounded-full bg-white/95 text-sm font-bold shadow-sm transition hover:scale-105", label ? "h-10 px-4 border border-line" : "grid size-9 place-items-center", className)}
    >
      <Heart className={cn("size-[18px]", saved ? "fill-accent text-accent" : "text-ink")} />
      {label && (saved ? "Saved" : "Save")}
    </button>
  );
}
