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
      <div className="relative isolate flex min-h-[380px] items-end overflow-hidden rounded-[28px] bg-[#183a28] p-6 text-white md:min-h-[460px] md:p-9">
        {pics[0] ? <Image src={pics[0]} alt={title} fill priority sizes="(max-width:1320px) 100vw, 1320px" className="-z-10 object-cover" /> : <InitialsCover name={title} size="xl" className="-z-10 place-items-end justify-items-end p-10 max-md:hidden" />}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#04302aeb_0%,#04302a94_48%,#04302a14_100%),linear-gradient(0deg,#04302ab3,transparent_62%)] max-md:bg-[linear-gradient(0deg,#04302af0,#04302a40)]" />
        <div className="flex w-full flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[740px]">{overlay}</div>
          <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
            {actions}
            <div className="flex gap-2">
              {videoUrl && <a href={videoUrl} target="_blank" rel="noopener" className="flex h-10 items-center gap-2 rounded-xl bg-white/15 px-3.5 text-sm font-bold backdrop-blur hover:bg-white/25"><Play className="size-4 fill-current" /> Video</a>}
              {pics.length > 0 && <button type="button" onClick={() => setOpen(0)} className="flex h-10 items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-bold text-ink shadow-lg hover:bg-brand-mint"><Images className="size-4" /> {pics.length} {pics.length === 1 ? "photo" : "photos"}</button>}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-stretch gap-3">
        <div className="flex-1 rounded-[22px] border border-line bg-white p-5 shadow-[0_6px_24px_-18px_#0b2a1c66]">{facts}</div>
        {pics.slice(1, 3).map((src, i) => (
          <button key={src} type="button" onClick={() => setOpen(i + 1)} className="group relative hidden w-[136px] shrink-0 overflow-hidden rounded-[20px] bg-[#81947c] lg:block" aria-label={`Open photo ${i + 2}`}>
            <Image src={src} alt={`${title}, photo ${i + 2}`} fill sizes="136px" className="object-cover transition duration-500 group-hover:scale-110" />
            {i === 1 && pics.length > 3 && <span className="absolute inset-0 grid place-items-center bg-black/45 text-lg font-extrabold text-white">+{pics.length - 3}</span>}
          </button>
        ))}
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
            <Image src={pics[open]} alt={`${title}, photo ${open + 1}`} fill sizes="90vw" className="object-contain" />
          </div>
          <p className="absolute bottom-4 text-sm text-white/80">{open + 1} / {pics.length}</p>
        </div>
      )}
    </>
  );
}
