"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, Play, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { InitialsCover } from "@/components/site/initials-cover";

/** Five-photo mosaic with a full-screen viewer, in the style of the reference tour page. */
export function Gallery({ images, title, videoUrl }: { images: string[]; title: string; videoUrl?: string | null }) {
  const pics = Array.from(new Set(images.filter(Boolean)));
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i == null ? i : (i + d + pics.length) % pics.length)), [pics.length]);

  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close, step]);

  if (!pics.length) return null;
  const shown = pics.slice(0, 5);
  if (!pics.length)
    return (
      <div className="relative h-[240px] overflow-hidden rounded-2xl md:h-[340px]">
        <InitialsCover name={title} size="xl" />
      </div>
    );
  return (
    <>
      <div className={cn("relative grid gap-2 overflow-hidden rounded-2xl", shown.length >= 3 ? "h-[300px] grid-cols-4 grid-rows-2 md:h-[440px]" : "h-[300px] grid-cols-1 md:h-[440px]")}>
        {shown.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setOpen(i)}
            className={cn(
              "group relative overflow-hidden bg-[#dfe6dc]",
              shown.length >= 3 && i === 0 && "col-span-4 row-span-2 md:col-span-2",
              shown.length >= 3 && i > 0 && "hidden md:block",
              shown.length === 3 && i > 0 && "md:col-span-2",
              shown.length === 4 && i === 3 && "md:col-span-2",
            )}
            aria-label={`Open photo ${i + 1} of ${pics.length}`}
          >
            <Image src={src} alt={i === 0 ? title : ""} fill priority={i === 0} sizes={i === 0 ? "(max-width:768px) 100vw, 50vw" : "25vw"} className="object-cover transition-transform duration-500 group-hover:scale-105" />
          </button>
        ))}
        <div className="absolute bottom-3 right-3 flex gap-2">
          {videoUrl && (
            <a href={videoUrl} target="_blank" rel="noopener" className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold shadow"><Play className="size-3.5 fill-current" /> Play video</a>
          )}
          <button type="button" onClick={() => setOpen(0)} className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold shadow">
            <Images className="size-3.5" /> {pics.length} {pics.length === 1 ? "photo" : "photos"}
          </button>
        </div>
      </div>
      {open != null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90" role="dialog" aria-modal="true" aria-label={`${title} photos`} onClick={close}>
          <button className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/15 text-white" onClick={close} aria-label="Close"><X className="size-5" /></button>
          {pics.length > 1 && (
            <>
              <button className="absolute left-3 grid size-11 place-items-center rounded-full bg-white/15 text-white" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous photo"><ChevronLeft /></button>
              <button className="absolute right-3 grid size-11 place-items-center rounded-full bg-white/15 text-white" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next photo"><ChevronRight /></button>
            </>
          )}
          <div className="relative h-[80vh] w-[min(1100px,90vw)]" onClick={(e) => e.stopPropagation()}>
            <Image src={pics[open]} alt={`${title} — photo ${open + 1}`} fill sizes="90vw" className="object-contain" />
          </div>
          <p className="absolute bottom-4 text-sm text-white/80">{open + 1} / {pics.length}</p>
        </div>
      )}
    </>
  );
}
