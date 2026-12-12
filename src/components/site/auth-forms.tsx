"use client";
import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset, signIn, signUp, type AuthState } from "@/app/actions/auth";

function Notice({ state }: { state: AuthState }) {
  if (state?.error) return <p className="rounded-lg bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{state.error}</p>;
  if (state?.message) return <p className="rounded-lg bg-brand-mint p-3 text-sm text-brand-deep" role="status">{state.message}</p>;
  return null;
}

export function LoginForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const [state, action, pending] = useActionState(signIn, linkError ? { error: "That link has expired or was already used. Sign in, or request a new one." } : undefined);
  const [resetState, resetAction, resetPending] = useActionState(requestPasswordReset, undefined);
  const [show, setShow] = useState(false);
  const field = "h-12 w-full rounded-xl border border-line bg-[#f8faf9] pl-11 pr-4 text-[15px] outline-none transition placeholder:text-[#9aa79e] focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10";
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Notice state={state} />
      <Notice state={resetState} />
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-bold">Email</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#9aa79e]" />
          <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" className={field} />
        </div>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label htmlFor="password" className="text-sm font-bold">Password</label>
          <button type="submit" formAction={resetAction} formNoValidate disabled={resetPending} className="tap text-[13px] font-bold text-brand hover:underline disabled:opacity-60" title="Enter your email above, then tap to get a reset link">
            {resetPending ? "Sending link…" : "Forgot password?"}
          </button>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#9aa79e]" />
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required minLength={8} placeholder="Your password" className={field + " pr-12"} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-[#7a877e] hover:bg-[#eef2ef] hover:text-ink">
            {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        </div>
      </div>
      <button type="submit" disabled={pending} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#0b7b6c,#0d9482)] text-[15px] font-bold text-white shadow-[0_12px_24px_-12px_#0d9482] transition hover:shadow-[0_14px_28px_-12px_#0d9482] disabled:opacity-70">
        {pending ? <><Loader2 className="size-4 animate-spin" /> Signing in…</> : <>Sign in <ArrowRight className="size-4" /></>}
      </button>
    </form>
  );
}

export function SignupForm({ defaultType = "company", next }: { defaultType?: "company" | "customer"; next?: string }) {
  const [state, action, pending] = useActionState(signUp, undefined);
  const [type, setType] = useState(defaultType);
  if (state?.message) return <Notice state={state} />;
  return (
    <form action={action} className="space-y-4">
      <Notice state={state} />
      {next && <input type="hidden" name="next" value={next} />}
      <fieldset>
        <legend className="mb-2 text-sm font-bold">I want to</legend>
        <div className="grid grid-cols-2 gap-2">
          {([["customer", "Plan a trip", "Save tours and track enquiries"], ["company", "List my business", "Tour operator, hotel or car hire"]] as const).map(([v, t, d]) => (
            <label key={v} className={`cursor-pointer rounded-xl border-2 p-3 text-sm transition ${type === v ? "border-brand bg-brand-mint" : "border-line hover:border-brand/50"}`}>
              <input type="radio" name="accountType" value={v} checked={type === v} onChange={() => setType(v)} className="sr-only" />
              <strong className="block">{t}</strong><span className="text-xs text-muted">{d}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <Label htmlFor="fullName">Your name</Label>
        <Input id="fullName" name="fullName" autoComplete="name" />
      </div>
      <div>
        <Label htmlFor="email">{type === "company" ? "Work email" : "Email"}</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        <p className="mt-1 text-xs text-muted">At least 8 characters.</p>
      </div>
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Creating account…" : "Create account"}</Button>
    </form>
  );
}
