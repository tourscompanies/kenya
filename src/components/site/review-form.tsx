"use client";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, CheckCircle2, Star, X } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { reviewSchema, type ReviewInput } from "@/lib/validation";
import { submitReview } from "@/app/actions/enquiry";
import { cn } from "@/lib/utils";

export function ReviewForm({ packageId }: { packageId: string }) {
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [hover, setHover] = useState(0);
  const [pending, start] = useTransition();
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setPhotoMsg(null); setUploading(true);
    try {
      for (const f of Array.from(files).slice(0, 3 - photos.length)) {
        const fd = new FormData(); fd.append("file", f); fd.append("prefix", "review");
        const r = await fetch("/api/media/upload", { method: "POST", body: fd });
        const j = await r.json().catch(() => ({}));
        if (r.status === 401) { setPhotoMsg("Sign in to add photos to your review."); break; }
        if (!r.ok || !j.url) { setPhotoMsg(j.error ?? "That photo could not be uploaded."); break; }
        setPhotos((p) => [...p, j.url].slice(0, 3));
      }
    } finally { setUploading(false); }
  }
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<ReviewInput>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { packageId, name: "", email: "", rating: 0, title: "", body: "", website: "" },
  });
  const rating = Number(watch("rating")) || 0;
  if (done)
    return (
      <div className="rounded-xl bg-brand-mint p-5 text-center" role="status">
        <CheckCircle2 className="mx-auto mb-2 size-8 text-brand" />
        <p className="font-extrabold">Thanks for your review</p>
        <p className="text-sm text-muted">It will appear once our team has checked it.</p>
      </div>
    );
  return (
    <form
      noValidate
      className="space-y-4 rounded-2xl bg-white p-6"
      onSubmit={handleSubmit((v) => start(async () => {
        setErr(null);
        const r = await submitReview({ ...v, photos });
        if (r.ok) setDone(true); else setErr(r.error);
      }))}
    >
      <h3 className="text-lg font-extrabold">Write a review</h3>
      <div>
        <Label>Your rating</Label>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onMouseEnter={() => setHover(n)} onClick={() => setValue("rating", n, { shouldValidate: true })}>
              <Star className={cn("size-7", (hover || rating) >= n ? "fill-[#f4b400] text-[#f4b400]" : "text-[#cfd6cf]")} />
            </button>
          ))}
        </div>
        {errors.rating && <p className="mt-1 text-xs text-accent">{errors.rating.message}</p>}
      </div>
      <div className="hidden" aria-hidden><input tabIndex={-1} autoComplete="off" {...register("website")} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="rv-name">Name</Label>
          <Input id="rv-name" autoComplete="name" {...register("name")} aria-invalid={!!errors.name} />
          {errors.name && <p className="mt-1 text-xs text-accent">{errors.name.message}</p>}
        </div>
        <div>
          <Label htmlFor="rv-email">Email (not published)</Label>
          <Input id="rv-email" type="email" autoComplete="email" {...register("email")} aria-invalid={!!errors.email} />
          {errors.email && <p className="mt-1 text-xs text-accent">{errors.email.message}</p>}
        </div>
      </div>
      <div>
        <Label htmlFor="rv-title">Title</Label>
        <Input id="rv-title" {...register("title")} />
      </div>
      <div>
        <Label htmlFor="rv-body">Your review</Label>
        <Textarea id="rv-body" rows={4} {...register("body")} aria-invalid={!!errors.body} placeholder="What was the trip like? Guide, vehicle, accommodation, value…" />
        {errors.body && <p className="mt-1 text-xs text-accent">{errors.body.message}</p>}
      </div>
      <div>
        <Label>Photos (optional, up to 3)</Label>
        <div className="flex flex-wrap items-center gap-2">
          {photos.map((src) => (
            <span key={src} className="relative size-16 overflow-hidden rounded-xl ring-1 ring-sand-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-full object-cover" />
              <button type="button" aria-label="Remove photo" onClick={() => setPhotos((p) => p.filter((x) => x !== src))} className="absolute right-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-black/60 text-white"><X className="size-3" /></button>
            </span>
          ))}
          {photos.length < 3 && (
            <label className="flex h-16 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-sand-200 px-4 text-sm font-semibold text-muted hover:border-brand-400 hover:text-brand-700">
              <Camera className="size-5" />{uploading ? "Uploading…" : "Add photos"}
              <input type="file" accept="image/*" multiple className="sr-only" disabled={uploading} onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
        {photoMsg && <p className="mt-1 text-xs text-accent">{photoMsg} {photoMsg.startsWith("Sign in") && <a href={`/login?next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname + "#reviews" : "/")}`} className="font-bold underline">Sign in</a>}</p>}
      </div>
      {err && <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{err}</p>}
      <Button type="submit" disabled={pending} className="h-12 rounded-full bg-brand-800 px-6 hover:bg-brand-900">{pending ? "Posting…" : "Post review"}</Button>
      <p className="text-xs text-muted">Reviews are checked before they’re published.</p>
    </form>
  );
}
