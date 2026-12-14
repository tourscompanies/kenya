"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, X } from "@/lib/icons";
import { isPrebuiltImage } from "@/lib/image-delivery";
import { InitialsCover } from "./initials-cover";

type Photo = { src: string; label: string; credit?: string };
export function CompanyPhotoGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const pics = photos.filter((p, i) => photos.findIndex(q => q.src === p.src) === i);
  const visible = pics.slice(0, 4);
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const show = (i: number) => { setIndex(i); setOpen(true); dialog.current?.showModal(); };
  const step = (d: number) => setIndex(i => (i + d + pics.length) % pics.length);
  if (!pics.length) return <div className="relative h-[210px] overflow-hidden rounded-[22px] bg-brand-deep sm:h-[300px] lg:h-[350px]"><InitialsCover name={title} size="xl" /></div>;
  const cols = visible.length === 1 ? "md:grid-cols-1" : visible.length === 2 ? "md:grid-cols-[2fr_1fr]" : "md:grid-cols-[2.2fr_1fr_1fr]";
  return <>
    <div className={`relative grid h-[210px] grid-cols-1 grid-rows-2 gap-1.5 overflow-hidden rounded-[22px] bg-brand-deep sm:h-[280px] md:h-[320px] lg:h-[360px] ${cols}`}>
      {visible.map((p, i) => <button key={p.src} type="button" onClick={() => show(i)} aria-label={`View ${p.label}`} className={`group relative overflow-hidden bg-brand-deep text-left ${i === 0 ? "row-span-2" : "hidden md:block"} ${i === 1 || (visible.length === 3 && i === 2) ? "md:row-span-2" : ""}`}>
        <Image src={p.src} alt={p.label} fill unoptimized={isPrebuiltImage(p.src)} priority={i === 0} sizes={i === 0 ? "(max-width: 767px) 100vw, 65vw" : "25vw"} className="object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-[1.03]" />
        {i > 0 && <span className="absolute inset-x-0 bottom-0 bg-black/65 px-3 py-2 text-xs font-bold text-white">{p.label}</span>}
        {p.credit && <span className="absolute bottom-2 left-2 rounded bg-black/65 px-2 py-1 text-[10px] text-white">Photo: {p.credit}</span>}
      </button>)}
      <button type="button" onClick={() => show(0)} className="absolute bottom-3 right-3 inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-extrabold text-brand-deep shadow-md"><Images className="size-4" /> View photos ({pics.length})</button>
    </div>
    <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={`${title} photo gallery`} className="fixed inset-0 m-auto max-h-[95dvh] w-[min(95vw,1050px)] max-w-none rounded-2xl bg-[#102e2b] p-4 text-white backdrop:bg-black/85" onKeyDown={e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }}>
      <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm font-bold">{pics[index]?.label}</p><button type="button" aria-label="Close photos" onClick={() => dialog.current?.close()} className="grid size-10 place-items-center rounded-full bg-white/15"><X className="size-5" /></button></div>
      {open && pics[index] && <div className="relative h-[min(62dvh,650px)]"><Image src={pics[index].src} alt={pics[index].label} fill unoptimized={isPrebuiltImage(pics[index].src)} sizes="95vw" className="object-contain" /></div>}
      <div className="mt-3 flex items-center justify-between gap-3"><button type="button" aria-label="Previous photo" disabled={pics.length < 2} onClick={() => step(-1)} className="grid size-10 place-items-center rounded-full bg-white/15 disabled:opacity-30"><ChevronLeft className="size-5" /></button><p className="text-center text-xs">{index + 1} / {pics.length}{pics[index]?.credit && ` · Photo: ${pics[index].credit}`}</p><button type="button" aria-label="Next photo" disabled={pics.length < 2} onClick={() => step(1)} className="grid size-10 place-items-center rounded-full bg-white/15 disabled:opacity-30"><ChevronRight className="size-5" /></button></div>
    </dialog>
  </>;
}
