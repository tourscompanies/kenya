"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enquirySchema, type EnquiryInput } from "@/lib/validation";
import { submitEnquiry } from "@/app/actions/enquiry";

type Props = {
  companyId: string;
  companyName: string;
  hotelId?: string;
  vehicleId?: string;
  dateLabel?: string;
  messagePlaceholder?: string;
  packageId?: string;
  departureId?: string;
  departureLabel?: string;
  travellers?: number;
  isSample?: boolean;
};

export function EnquiryForm({ companyId, companyName, hotelId, vehicleId, dateLabel = "Preferred date", messagePlaceholder, packageId, departureId, departureLabel, travellers = 2, isSample }: Props) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<EnquiryInput>({
    resolver: zodResolver(enquirySchema),
    values: { companyId, hotelId: hotelId ?? "", vehicleId: vehicleId ?? "", packageId: packageId ?? "", departureId: departureId ?? "", name: "", email: "", phone: "", travellers, travelDate: "", message: "", website: "" },
    resetOptions: { keepDirtyValues: true },
  });

  if (done)
    return (
      <div className="rounded-xl bg-brand-mint p-5 text-center" role="status">
        <CheckCircle2 className="mx-auto mb-2 size-8 text-brand" />
        <p className="font-extrabold">Enquiry sent to {companyName}</p>
        <p className="mt-1 text-sm text-muted">They’ll reply to the email address you gave. No payment has been taken.</p>
      </div>
    );

  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) =>
        start(async () => {
          setServerError(null);
          const r = await submitEnquiry(v);
          if (r.ok) setDone(true);
          else setServerError(r.error);
        }),
      )}
      className="space-y-3.5"
    >
      {isSample && <p className="rounded-lg bg-accent-soft p-3 text-xs text-[#a51b21]">This is a sample listing. The form shows how enquiries work, but nothing will be sent.</p>}
      {departureLabel && (
        <p className="rounded-lg bg-cream px-3 py-2 text-sm">
          Departure: <strong>{departureLabel}</strong>
        </p>
      )}
      <div className="hidden" aria-hidden>
        <label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label>
      </div>
      <div>
        <Label htmlFor="enq-name">Your name</Label>
        <Input id="enq-name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} />
        {errors.name && <p className="mt-1 text-xs text-accent">{errors.name.message}</p>}
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <Label htmlFor="enq-email">Email</Label>
          <Input id="enq-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
          {errors.email && <p className="mt-1 text-xs text-accent">{errors.email.message}</p>}
        </div>
        <div>
          <Label htmlFor="enq-phone">Phone (optional)</Label>
          <Input id="enq-phone" type="tel" autoComplete="tel" placeholder="+254…" aria-invalid={!!errors.phone} {...register("phone")} />
          {errors.phone && <p className="mt-1 text-xs text-accent">{errors.phone.message}</p>}
        </div>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <Label htmlFor="enq-trav">{hotelId ? "Guests" : vehicleId ? "Passengers" : "Travellers"}</Label>
          <Input id="enq-trav" type="number" min={1} max={100} aria-invalid={!!errors.travellers} {...register("travellers")} />
          {errors.travellers && <p className="mt-1 text-xs text-accent">{errors.travellers.message}</p>}
        </div>
        {!departureId && (
          <div>
            <Label htmlFor="enq-date">{dateLabel}</Label>
            <Input id="enq-date" type="date" {...register("travelDate")} />
          </div>
        )}
      </div>
      <div>
        <Label htmlFor="enq-msg">Message</Label>
        <Textarea id="enq-msg" rows={4} placeholder={messagePlaceholder ?? "Tell them about your trip: interests, budget, accommodation level…"} {...register("message")} />
      </div>
      {serverError && <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#a51b21]" role="alert">{serverError}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        <Send /> {pending ? "Sending…" : `Send enquiry to ${companyName}`}
      </Button>
      <p className="text-center text-[11px] text-muted">Your details go only to this company. No payment is taken.</p>
    </form>
  );
}
