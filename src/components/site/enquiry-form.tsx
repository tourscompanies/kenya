"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Loader2, Mail, MessageSquare, Phone, Send, ShieldCheck, UserRound, Users, type LucideIcon } from "@/lib/icons";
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

const DRAFT_TTL = 7 * 24 * 60 * 60 * 1000;
const DRAFT_PREFERENCE = "tck:enquiry:remember:v1";
const draftFields = ["name", "email", "phone", "travelDate", "message"] as const;

function removeDraft(key: string) {
  try { window.localStorage.removeItem(key); } catch { /* browser storage may be unavailable */ }
}

function saveDraft(key: string, values: EnquiryInput, defaultTravellers: number): "saved" | "empty" | "unavailable" {
  try {
    const fields = Object.fromEntries(draftFields.map(field => [field, typeof values[field] === "string" ? values[field] : ""]));
    const count = typeof values.travellers === "number" || typeof values.travellers === "string" ? values.travellers : defaultTravellers;
    if (!Object.values(fields).some(Boolean) && String(count) === String(defaultTravellers)) {
      window.localStorage.removeItem(key);
      return "empty";
    }
    window.localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), fields: { ...fields, travellers: count } }));
    return "saved";
  } catch { return "unavailable"; }
}

const inputStyle = "box-border w-full max-w-full min-w-0 min-h-[52px] rounded-xl border-[#dce5e0] bg-[#fbfcfa] pl-11 pr-3 text-base focus-visible:bg-white";

function Field({ id, label, icon: Icon, optional, error, children }: { id: string; label: string; icon: LucideIcon; optional?: boolean; error?: string; children: ReactNode }) {
  return (
    <div className="w-full max-w-full min-w-0">
      <Label htmlFor={id} className="mb-2 flex flex-wrap items-baseline gap-x-1.5 text-[13px] font-semibold text-ink">
        {label}{optional ? <span className="text-[11px] font-normal text-muted">(optional)</span> : <span className="text-accent" aria-hidden="true">*</span>}
      </Label>
      <div className="relative w-full max-w-full min-w-0">
        <Icon className="pointer-events-none absolute left-3.5 top-[17px] size-[18px] text-brand/75" aria-hidden="true" />
        {children}
      </div>
      {error && <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-[#b42318]" role="alert">{error}</p>}
    </div>
  );
}

export function EnquiryForm({ companyId, companyName, hotelId, vehicleId, dateLabel = "Preferred date", messagePlaceholder, packageId, departureId, departureLabel, travellers = 2, isSample, whatsapp, about }: Props) {
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const described = (field: string, error: unknown) => error ? `${id(field)}-error` : undefined;
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, getValues, reset, watch, formState: { errors } } = useForm<EnquiryInput>({
    resolver: zodResolver(enquirySchema),
    values: { companyId, hotelId: hotelId ?? "", vehicleId: vehicleId ?? "", packageId: packageId ?? "", departureId: departureId ?? "", name: "", email: "", phone: "", travellers, travelDate: "", message: "", website: "" },
    resetOptions: { keepDirtyValues: true },
  });

  const draftKey = `tck:enquiry:draft:v1:${[companyId, hotelId, vehicleId, packageId, departureId].map(value => encodeURIComponent(value ?? "")).join(":")}`;
  const rememberRef = useRef(false);
  const [remember, setRemember] = useState(false);
  const [draftStatus, setDraftStatus] = useState<"empty" | "saved" | "restored" | "unavailable">("empty");
  useEffect(() => {
    if (isSample) return;
    rememberRef.current = false;
    try {
      const enabled = window.localStorage.getItem(DRAFT_PREFERENCE) !== "off";
      setRemember(enabled);
      rememberRef.current = enabled;
      setDraftStatus("empty");
      if (!enabled) removeDraft(draftKey);
      else {
        const raw = window.localStorage.getItem(draftKey);
        if (raw) {
          try {
            const saved = JSON.parse(raw);
            if (typeof saved.savedAt !== "number" || Date.now() - saved.savedAt > DRAFT_TTL || saved.savedAt > Date.now() || !saved.fields || typeof saved.fields !== "object") removeDraft(draftKey);
            else {
              const restored = { ...getValues() };
              for (const field of draftFields) {
                const value = saved.fields[field];
                if (typeof value === "string") restored[field] = value.slice(0, field === "message" ? 4000 : 200);
              }
              const count = saved.fields.travellers;
              if ((typeof count === "number" || typeof count === "string") && String(count).length <= 8) restored.travellers = count;
              reset(restored);
              setDraftStatus("restored");
            }
          } catch { removeDraft(draftKey); }
        }
      }
    } catch { rememberRef.current = false; setRemember(false); setDraftStatus("unavailable"); }
    const subscription = watch((_values, event) => {
      if (!rememberRef.current || !event.name || ![...draftFields, "travellers"].includes(event.name as typeof draftFields[number] | "travellers")) return;
      setDraftStatus(saveDraft(draftKey, getValues(), travellers));
    });
    return () => subscription.unsubscribe();
  }, [draftKey, isSample, getValues, reset, watch, travellers]);

  function changeRemember(enabled: boolean) {
    rememberRef.current = enabled;
    setRemember(enabled);
    try {
      if (!enabled) {
        window.localStorage.setItem(DRAFT_PREFERENCE, "off");
        for (let i = window.localStorage.length - 1; i >= 0; i--) {
          const key = window.localStorage.key(i);
          if (key?.startsWith("tck:enquiry:draft:v1:")) window.localStorage.removeItem(key);
        }
        setDraftStatus("empty");
      } else {
        window.localStorage.removeItem(DRAFT_PREFERENCE);
        setDraftStatus(saveDraft(draftKey, getValues(), travellers));
      }
    } catch { rememberRef.current = false; setRemember(false); setDraftStatus("unavailable"); }
  }

  function clearDraft() {
    reset({ ...getValues(), name: "", email: "", phone: "", travelDate: "", message: "", travellers });
    removeDraft(draftKey);
    setDraftStatus("empty");
  }

  const ownWa = whatsapp || null;
  const waTo = ownWa ?? waNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);

  if (done)
    return (
      <div className="rounded-2xl border border-brand/20 bg-brand-mint p-6 text-center" role="status">
        <span className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-white text-brand shadow-sm"><CheckCircle2 className="size-8" /></span>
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
          try {
            const r = await submitEnquiry(v);
            if (r.ok) {
              rememberRef.current = false;
              removeDraft(draftKey);
              setDone(true);
            }
            else setServerError(r.error);
          } catch {
            setServerError("We couldn’t send your enquiry. Please try again.");
          }
        }),
      )}
      className="@container w-full max-w-full min-w-0 space-y-5"
      aria-busy={pending}
    >
      {isSample && <p className="rounded-lg bg-accent-soft p-3 text-xs text-[#b83300]">This is a sample listing. The form shows how enquiries work, but nothing will be sent.</p>}
      {departureLabel && (
        <p className="rounded-lg bg-cream px-3 py-2 text-sm">
          Departure: <strong>{departureLabel}</strong>
        </p>
      )}
      <div className="hidden" aria-hidden>
        <label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label>
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-brand/15 bg-brand-mint/50 px-3 py-2.5 text-xs font-semibold text-brand-deep">
        <CheckCircle2 className="size-4 shrink-0 text-brand" aria-hidden="true" /> Free enquiry · No payment required
      </div>
      {!isSample && <div className="space-y-1.5 rounded-xl border border-line bg-[#f8faf8] px-3 py-2.5 text-xs text-muted">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex min-h-8 cursor-pointer items-center gap-2 font-medium text-ink"><input type="checkbox" checked={remember} onChange={event => changeRemember(event.target.checked)} className="size-4 shrink-0 accent-[#0d9482]" /> Remember on this device</label>
          {(draftStatus === "saved" || draftStatus === "restored") && <button type="button" onClick={clearDraft} className="min-h-8 font-semibold text-brand underline underline-offset-2">Clear draft</button>}
        </div>
        <p role="status">{draftStatus === "unavailable" ? "Draft storage is unavailable in this browser." : draftStatus === "restored" ? "Your saved draft has been restored." : draftStatus === "saved" ? "Draft saved on this device." : remember ? "Your draft will be saved here for up to 7 days." : "Draft saving is off."}</p>
        {remember && <p>Turn off on shared devices. Nothing is sent until you choose to send.</p>}
      </div>}
      <fieldset className="min-w-0 space-y-3.5">
        <legend className="mb-3 flex w-full items-center gap-2 text-sm font-bold text-ink"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-mint text-xs text-brand">1</span>Your contact details</legend>
        <Field id={id("name")} label="Full name" icon={UserRound} error={errors.name?.message}>
          <Input id={id("name")} className={inputStyle} autoComplete="name" placeholder="Your full name" required maxLength={120} aria-invalid={!!errors.name} aria-describedby={described("name", errors.name)} {...register("name")} />
        </Field>
        <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5 @lg:grid-cols-2">
          <Field id={id("email")} label="Email address" icon={Mail} error={errors.email?.message}>
            <Input id={id("email")} className={inputStyle} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" required maxLength={200} aria-invalid={!!errors.email} aria-describedby={described("email", errors.email)} {...register("email")} />
          </Field>
          <Field id={id("phone")} label="Phone number" icon={Phone} optional error={errors.phone?.message}>
            <Input id={id("phone")} className={inputStyle} type="tel" inputMode="tel" autoComplete="tel" placeholder="+254…" aria-invalid={!!errors.phone} aria-describedby={described("phone", errors.phone)} {...register("phone")} />
          </Field>
        </div>
      </fieldset>
      <fieldset className="w-full max-w-full min-w-0 space-y-3.5 border-t border-line pt-3">
        <legend className="mb-1 flex items-center gap-2 pr-3 text-sm font-bold text-ink"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-mint text-xs text-brand">2</span>Your trip details</legend>
        <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5 @lg:grid-cols-2">
          <Field id={id("travellers")} label={hotelId ? "Guests" : vehicleId ? "Passengers" : "Travellers"} icon={Users} error={errors.travellers?.message}>
            <Input id={id("travellers")} className={inputStyle} type="number" inputMode="numeric" min={1} max={100} step={1} required aria-invalid={!!errors.travellers} aria-describedby={described("travellers", errors.travellers)} {...register("travellers")} />
          </Field>
          {!departureId && (
            <Field id={id("date")} label={dateLabel} icon={CalendarDays} optional error={errors.travelDate?.message}>
              <Input id={id("date")} className={inputStyle + " block appearance-none overflow-hidden pl-10 pr-2 [color-scheme:light] [&::-webkit-date-and-time-value]:min-w-0 [&::-webkit-date-and-time-value]:text-left [&::-webkit-datetime-edit]:min-w-0 [&::-webkit-datetime-edit]:p-0 [&::-webkit-calendar-picker-indicator]:m-0 [&::-webkit-calendar-picker-indicator]:p-0"} type="date" aria-invalid={!!errors.travelDate} aria-describedby={described("date", errors.travelDate)} {...register("travelDate")} />
            </Field>
          )}
        </div>
        <Field id={id("message")} label="How can we help?" icon={MessageSquare} optional error={errors.message?.message}>
          <Textarea id={id("message")} className={inputStyle + " h-auto min-h-[128px] resize-y py-3.5"} rows={4} maxLength={4000} placeholder={messagePlaceholder ?? "Tell us about your trip, destinations, budget or any special requests…"} aria-invalid={!!errors.message} aria-describedby={described("message", errors.message)} {...register("message")} />
        </Field>
      </fieldset>
      {serverError && <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{serverError}</p>}
      <button
        type="submit"
        disabled={pending}
        className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#0b7b6c,#0d9482_55%,#14b8a0)] min-h-[60px] px-3.5 py-3 text-left text-white shadow-[0_12px_28px_-14px_#0d9482] ring-1 ring-inset ring-white/10 transition hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-14px_#0d9482] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4300] focus-visible:ring-offset-2 active:translate-y-0 disabled:pointer-events-none disabled:opacity-70"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 transition group-hover:bg-[#EF4300]">
          {pending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5 transition group-hover:-rotate-12 group-hover:translate-x-0.5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-extrabold leading-tight">{pending ? "Sending your enquiry…" : "Send enquiry"}</span>
          <span className="block break-words text-xs font-medium text-white/80">to {companyName}</span>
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
      <p className="flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-muted"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" /><span>Your details are used to respond to your enquiry. No payment is taken.</span></p>
    </form>
  );
}
