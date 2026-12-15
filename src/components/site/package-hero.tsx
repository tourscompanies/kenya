"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, Play, X } from "@/lib/icons";
import { InitialsCover } from "@/components/site/initials-cover";

/** Full-width photo banner with the title over it, a fact strip with two thumbnails, and a photo viewer. */
export function PackageHero({ images, title, videoUrl, overlay, actions, facts }: {
  images: string[]; title: string; videoUrl?: string | null; overlay: React.ReactNode; actions: React.ReactNode; facts: React.ReactNode;
}) {
  const pics = Array.from(new Set(images.filter(Boolean)));
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i == null ? i : (i + d + pics.length) % pics.length)), [pics.length]);
  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, close, step]);

  return (
    <>
      <header className="mb-5 flex flex-col gap-4 px-0.5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 max-w-[850px]">{overlay}</div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 text-ink">{actions}</div>
      </header>
      <div className="relative overflow-hidden rounded-[24px] bg-[#183a28] shadow-[0_12px_30px_-18px_#193c2570] md:rounded-[30px]">
        <div className="relative aspect-[16/10] min-h-[180px] md:aspect-auto md:h-[clamp(270px,34vw,470px)]">
          {pics[0] ? <Image src={pics[0]} alt={title} fill priority sizes="(max-width: 767px) 100vw, 1320px" className="object-cover" /> : <InitialsCover name={title} size="xl" />}
        </div>
        {pics.length > 0 && (
          <button type="button" onClick={() => setOpen(0)} className="absolute bottom-3 right-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-ink shadow-md hover:bg-brand-mint md:bottom-5 md:right-5">
            <Images className="size-4" /> {pics.length} {pics.length === 1 ? "photo" : "photos"}
          </button>
        )}
        {videoUrl && <a href={videoUrl} target="_blank" rel="noopener" className="absolute bottom-3 left-3 inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-ink"><Play className="size-4" /> Video</a>}
      </div>
      <div className="mt-4 rounded-[22px] border border-[#dedfd5] bg-white p-4 shadow-[0_6px_20px_-16px_#193c2570] sm:p-5">{facts}</div>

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
            <Image src={pics[open]} alt={`${title}, photo ${open + 1}`} fill sizes="90vw" className="object-contain" />
          </div>
          <p className="absolute bottom-4 text-sm text-white/80">{open + 1} / {pics.length}</p>
        </div>
      )}
    </>
  );
}
