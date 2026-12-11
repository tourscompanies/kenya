"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { ArrowRight, CheckCircle2, Loader2, Send } from "lucide-react";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { enquirySchema, type EnquiryInput } from "@/lib/validation";
import { submitEnquiry } from "@/app/actions/enquiry";
import { waNumber } from "@/lib/utils";
import { WhatsAppEnquiryButton } from "./whatsapp-enquiry-button";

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
  /** The listing's WhatsApp number (digits, e.g. 2547…). Falls back to the site's own WhatsApp. */
  whatsapp?: string | null;
  /** What the enquiry is about, e.g. a hotel or vehicle name, added to the WhatsApp message. */
  about?: string;
};

export function EnquiryForm({ companyId, companyName, hotelId, vehicleId, dateLabel = "Preferred date", messagePlaceholder, packageId, departureId, departureLabel, travellers = 2, isSample, whatsapp, about }: Props) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, getValues, formState: { errors } } = useForm<EnquiryInput>({
    resolver: zodResolver(enquirySchema),
    values: { companyId, hotelId: hotelId ?? "", vehicleId: vehicleId ?? "", packageId: packageId ?? "", departureId: departureId ?? "", name: "", email: "", phone: "", travellers, travelDate: "", message: "", website: "" },
    resetOptions: { keepDirtyValues: true },
  });

  const ownWa = whatsapp || null;
  const waTo = ownWa ?? waNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);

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
      <button
        type="submit"
        disabled={pending}
        className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#0d6b35,#118743_55%,#18a556)] px-4 py-3 text-left text-white shadow-[0_12px_28px_-14px_#118743] ring-1 ring-inset ring-white/10 transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-14px_#118743] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CF2028] focus-visible:ring-offset-2 active:translate-y-0 disabled:pointer-events-none disabled:opacity-70"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 transition group-hover:bg-[#CF2028]">
          {pending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5 transition group-hover:-rotate-12 group-hover:translate-x-0.5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-extrabold leading-tight">{pending ? "Sending your enquiry…" : "Send enquiry"}</span>
          <span className="block truncate text-xs font-medium text-white/80">to {companyName}</span>
        </span>
        <ArrowRight className="size-5 shrink-0 opacity-70 transition group-hover:translate-x-1 group-hover:opacity-100" />
      </button>
      {waTo && (
        <WhatsAppEnquiryButton
          number={waTo}
          companyId={companyId}
          companyName={companyName}
          viaSite={!ownWa}
          disabled={isSample}
          buildMessage={() => {
            const v = getValues();
            return [
              ownWa ? `Hello ${companyName}, I found you on Tour Companies Kenya.` : `Hello Tour Companies Kenya, I'd like to enquire with ${companyName}.`,
              about && `Enquiry about: ${about}`,
              departureLabel && `Departure: ${departureLabel}`,
              v.name && `Name: ${v.name}`,
              v.travellers && `Travellers: ${v.travellers}`,
              v.travelDate && `${dateLabel}: ${v.travelDate}`,
              v.phone && `Phone: ${v.phone}`,
              v.email && `Email: ${v.email}`,
              v.message && `\n${v.message}`,
            ].filter(Boolean).join("\n");
          }}
        />
      )}
      <p className="text-center text-[11px] text-muted">Your details go only to this company. No payment is taken.</p>
    </form>
  );
}
