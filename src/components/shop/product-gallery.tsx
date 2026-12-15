"use client";
import { useState } from "react";
import Image from "next/image";
import { Package } from "@/lib/icons";
import { cn } from "@/lib/utils";

/** Product photos: one large image with thumbnails underneath (swipe row on phones). */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="grid aspect-square place-items-center rounded-[28px] bg-white text-brand-200 ring-1 ring-sand-200"><Package className="size-20" /></div>;
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-[28px] bg-white ring-1 ring-sand-200">
        <Image src={images[i]} alt={i ? `${name}, photo ${i + 1}` : name} fill priority sizes="(max-width:1023px) 100vw, 560px" className="object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {images.map((src, n) => (
            <button key={src + n} type="button" onClick={() => setI(n)} aria-label={`Show photo ${n + 1}`} aria-current={n === i}
              className={cn("relative size-[72px] shrink-0 overflow-hidden rounded-2xl bg-white ring-2 transition", n === i ? "ring-brand-600" : "ring-transparent opacity-75 hover:opacity-100")}>
              <Image src={src} alt="" fill sizes="72px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
