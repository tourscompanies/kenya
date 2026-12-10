"use client";
import { useActionState } from "react";
import { subscribeNewsletter } from "@/app/actions/customer";

export function NewsletterForm({ source = "footer", onRed = false }: { source?: string; onRed?: boolean }) {
  const [state, action, pending] = useActionState(subscribeNewsletter, undefined);
  if (state?.ok) return <p className="rounded-lg bg-white/10 p-3 text-[13px] text-white" role="status">Thanks — you’re on the list. You can unsubscribe from any email.</p>;
  return (
    <form action={action} className="space-y-2.5">
      <input type="hidden" name="source" value={source} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="flex overflow-hidden rounded-full bg-white p-1">
        <input type="email" name="email" required placeholder="Your email" aria-label="Email address" className="min-w-0 flex-1 bg-transparent px-3 text-sm text-ink outline-none" />
        <button disabled={pending} className={`rounded-full px-4 py-2 text-xs font-bold text-white disabled:opacity-60 ${onRed ? "bg-brand hover:bg-[#0c7037]" : "bg-accent hover:bg-[#b51c23]"}`}>{pending ? "…" : "Subscribe"}</button>
      </div>
      <label className={`flex items-start gap-2 text-[11px] leading-snug ${onRed ? "text-white/90" : "text-[#b2c5b4]"}`}>
        <input type="checkbox" name="consent" required className="mt-0.5 accent-[#cf2028]" />
        I agree to receive occasional travel ideas and offers by email.
      </label>
      {state?.error && <p className={`text-xs ${onRed ? "font-bold text-white" : "text-[#ffb4b8]"}`} role="alert">{state.error}</p>}
    </form>
  );
}
