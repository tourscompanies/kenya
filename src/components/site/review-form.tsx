"use client";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Star } from "@/lib/icons";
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
        const r = await submitReview(v);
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
      {err && <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{err}</p>}
      <Button type="submit" disabled={pending} className="h-12 rounded-full bg-brand-800 px-6 hover:bg-brand-900">{pending ? "Posting…" : "Post review"}</Button>
      <p className="text-xs text-muted">Reviews are checked before they’re published.</p>
    </form>
  );
}
