"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "@/lib/icons";
import { sendContactMessage, type ContactState } from "@/app/actions/contact";
import { CONTACT_TOPICS } from "@/lib/contact-topics";

const field = "h-12 w-full rounded-xl border border-line bg-[#f8faf9] px-4 text-[16px] outline-none transition placeholder:text-[#9aa79e] focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10";

type CaptchaApi = {
  render: (element: HTMLElement, options: { sitekey: string; size: "compact" | "normal"; callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void }) => number;
  reset: (id: number) => void;
};
function captchaApi() {
  return (window as Window & { grecaptcha?: CaptchaApi }).grecaptcha;
}

export function ContactForm({ topic, name, email, captchaSiteKey, subject, message, submitLabel }: { topic?: string; name?: string; email?: string; captchaSiteKey?: string; subject?: string; message?: string; submitLabel?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, undefined);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReady, setCaptchaReady] = useState(false);
  const [captchaError, setCaptchaError] = useState(false);
  const captchaHost = useRef<HTMLDivElement>(null);
  const captchaId = useRef<number | null>(null);
  useEffect(() => {
    if (!captchaSiteKey || !captchaReady || !captchaHost.current || captchaId.current !== null) return;
    const api = captchaApi();
    if (!api?.render) { setCaptchaError(true); return; }
    try {
      captchaId.current = api.render(captchaHost.current, {
        sitekey: captchaSiteKey, size: "compact",
        callback: token => { setCaptchaToken(token); setCaptchaError(false); },
        "expired-callback": () => setCaptchaToken(""),
        "error-callback": () => { setCaptchaToken(""); setCaptchaError(true); },
      });
    } catch { setCaptchaError(true); }
  }, [captchaSiteKey, captchaReady]);
  useEffect(() => {
    if (!state || state.ok || !captchaSiteKey) return;
    setCaptchaToken("");
    if (captchaId.current !== null) captchaApi()?.reset(captchaId.current);
  }, [state, captchaSiteKey]);
  if (state?.ok)
    return (
      <div className="py-8 text-center" role="status">
        <CheckCircle2 className="mx-auto size-12 text-brand" />
        <h3 className="mt-3 text-xl font-extrabold">Message sent</h3>
        <p className="mx-auto mt-1.5 max-w-[340px] text-sm text-muted">Thank you. We’ve emailed you a copy and our team will reply as soon as we can.</p>
      </div>
    );
  const f = state?.fields ?? {};
  const initialTopic = CONTACT_TOPICS.some(([k]) => k === (f.topic || topic)) ? (f.topic || topic) : "general";
  return (
    <form action={action} className="space-y-4" noValidate={false}>
      {state?.error && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-[#b83300]">{state.error}</p>}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">Your name</span>
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" defaultValue={f.name ?? name ?? ""} className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">Email</span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" defaultValue={f.email ?? email ?? ""} className={field} />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">Phone <span className="font-normal text-muted">(optional)</span></span>
          <input name="phone" type="tel" maxLength={40} autoComplete="tel" placeholder="+254…" defaultValue={f.phone ?? ""} className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">Topic</span>
          <select name="topic" defaultValue={initialTopic} className={field + " appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%236b7a70%22 stroke-width=%222.3%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:18px] bg-[right_14px_center] bg-no-repeat pr-10"}>
            {CONTACT_TOPICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">Subject <span className="font-normal text-muted">(optional)</span></span>
        <input name="subject" maxLength={200} defaultValue={f.subject ?? subject ?? ""} className={field} />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">Message</span>
        <textarea name="message" required minLength={10} maxLength={5000} rows={6} defaultValue={f.message ?? message ?? ""} placeholder="How can we help?" className={field + " h-auto min-h-[150px] py-3 leading-relaxed"} />
      </label>
      <p className="text-xs text-muted">Please don’t include passwords, card details or identity documents. By sending, you agree we may use your details to reply, as described in our <Link href="/privacy-policy" className="font-semibold text-brand hover:underline">Privacy Policy</Link>.</p>
      {captchaSiteKey && (
        <div className="min-w-0 space-y-2">
          <Script src="https://www.google.com/recaptcha/api.js?render=explicit" strategy="afterInteractive" onReady={() => setCaptchaReady(true)} onError={() => setCaptchaError(true)} />
          <div ref={captchaHost} className="min-h-[144px] w-full" />
          <input type="hidden" name="recaptchaToken" value={captchaToken} />
          {captchaError && <p role="alert" className="text-xs text-accent-dark">Verification could not load. Refresh the page or contact us by email.</p>}
        </div>
      )}
      <button disabled={pending || (!!captchaSiteKey && !captchaToken)} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#0b7b6c,#0d9482)] text-[16px] font-bold text-white shadow-[0_12px_24px_-12px_#0d9482] transition hover:shadow-[0_14px_28px_-12px_#0d9482] disabled:opacity-70 sm:w-auto sm:px-8">
        {pending ? <><Loader2 className="size-4 animate-spin" /> Sending…</> : <><Send className="size-4" /> {submitLabel ?? "Send message"}</>}
      </button>
    </form>
  );
}
