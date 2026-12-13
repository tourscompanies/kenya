"use client";
import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "@/lib/icons";
import { requestPasswordReset, signIn, signUp, signInWithGoogle, requestMagicLink, signupMagicLink, type AuthState } from "@/app/actions/auth";

const field = "box-border h-12 w-full min-w-0 rounded-lg border border-line bg-[#f8faf9] pl-11 pr-4 text-base outline-none transition placeholder:text-[#9aa79e] focus:border-brand focus:ring-4 focus:ring-brand/10";
const primary = "flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 text-[15px] font-bold text-white transition hover:bg-brand-deep disabled:opacity-60";

function Notice({ state }: { state: AuthState }) {
  if (state?.error) return <p className="rounded-xl bg-accent-soft p-3 text-sm text-[#b83300]" role="alert">{state.error}</p>;
  if (state?.message) return <p className="rounded-xl bg-brand-mint p-3 text-sm leading-relaxed text-brand-deep" role="status">{state.message}</p>;
  return null;
}

function GoogleButton({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signInWithGoogle, undefined);
  return (
    <form action={action} className="space-y-2">
      {next && <input type="hidden" name="next" value={next} />}
      <Notice state={state} />
      <button type="submit" disabled={pending} className="flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-[#dadce0] bg-white px-3 py-3 text-[15px] font-semibold text-[#202124] transition hover:bg-[#f8f9fa] hover:border-[#bdc1c6] focus-visible:outline-brand disabled:opacity-60">
        {pending ? <Loader2 className="size-5 animate-spin" /> : <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48" className="shrink-0"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.61l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.27 5.48-4.8 7.18l7.73 6c4.51-4.18 7.11-10.34 7.11-17.65Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.28-3.13.78-4.59l-7.98-6.19A23.87 23.87 0 0 0 0 24c0 3.88.93 7.54 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.87-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.14 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.5 42.62 14.62 48 24 48Z"/></svg>}
        {pending ? "Connecting to Google…" : "Continue with Google"}
      </button>
    </form>
  );
}

function Divider() {
  return <div className="flex items-center gap-3 py-1 text-xs font-medium text-muted"><span className="h-px flex-1 bg-line" />or continue with email<span className="h-px flex-1 bg-line" /></div>;
}

function PasswordField({ signup = false }: { signup?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="mb-1.5 block text-sm font-bold">Password</label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#9aa79e]" />
        <input id="password" name="password" type={show ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} required minLength={8} placeholder={signup ? "At least 8 characters" : "Your password"} className={field + " pr-12"} />
        <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-[#eef2ef]">{show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}</button>
      </div>
    </div>
  );
}

export function LoginForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const [mode, setMode] = useState<"magic" | "password">("magic");
  const [email, setEmail] = useState("");
  const [state, action, pending] = useActionState(signIn, undefined);
  const [magicState, magicAction, magicPending] = useActionState(requestMagicLink, undefined);
  const [resetState, resetAction, resetPending] = useActionState(requestPasswordReset, undefined);
  const busy = pending || magicPending || resetPending;
  return (
    <div className="space-y-4">
      {linkError && <Notice state={{ error: "That link has expired or was already used. Request a new link or sign in again." }} />}
      <GoogleButton next={next} />
      <Divider />
      <form action={mode === "magic" ? magicAction : action} className="space-y-3">
        {next && <input type="hidden" name="next" value={next} />}
        <Notice state={mode === "magic" ? magicState : state} />
        {mode === "password" && <Notice state={resetState} />}
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-bold">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#9aa79e]" />
            <input id="email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required maxLength={200} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className={field} />
          </div>
        </div>
        {mode === "password" ? <>
          <PasswordField />
          <button type="submit" formAction={resetAction} formNoValidate disabled={busy} className="block min-h-8 text-sm font-semibold text-brand hover:underline">{resetPending ? "Sending…" : "Forgot password?"}</button>
        </> : <p className="text-xs leading-relaxed text-muted">We’ll email you a secure, one-time link to sign in or create a traveller account. No password needed.</p>}
        <button type="submit" disabled={busy} className={primary}>
          {busy ? <><Loader2 className="size-4 animate-spin" /> {magicPending ? "Sending link…" : resetPending ? "Sending…" : "Signing in…"}</> : mode === "magic" ? <><Mail className="size-4" /> Send me a magic link</> : <>Sign in <ArrowRight className="size-4" /></>}
        </button>
        <button type="button" disabled={busy} onClick={() => setMode(m => m === "magic" ? "password" : "magic")} className="min-h-10 w-full text-center text-xs font-semibold text-brand hover:underline">{mode === "magic" ? "Sign in with password instead" : "Sign in with a magic link instead"}</button>
      </form>
    </div>
  );
}

export function SignupForm({ defaultType = "company", next }: { defaultType?: "company" | "customer"; next?: string }) {
  const [state, action, pending] = useActionState(signUp, undefined);
  const [magicState, magicAction, magicPending] = useActionState(signupMagicLink, undefined);
  const [type, setType] = useState(defaultType);
  const [mode, setMode] = useState<"magic" | "password">("magic");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const busy = pending || magicPending;
  const activeState = mode === "magic" ? magicState : state;
  return (
    <div className="space-y-4">
      <GoogleButton next={next} />
      <p className="text-xs text-muted">New Google accounts can access both traveller and business dashboards. To choose an account type at registration, continue with email below.</p>
      <Divider />
      <form action={mode === "magic" ? magicAction : action} className="space-y-3">
        <Notice state={activeState} />
        {next && <input type="hidden" name="next" value={next} />}
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-bold">I want to</legend>
          <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
            {([["customer", "Plan a trip", "Save tours and track enquiries"], ["company", "List my business", "Tour operator, hotel or car hire"]] as const).map(([v,t,d]) => (
              <label key={v} className={`cursor-pointer rounded-xl border-2 p-3 text-sm transition focus-within:ring-2 focus-within:ring-brand ${type === v ? "border-brand bg-brand-mint" : "border-line hover:border-brand/50"}`}>
                <input type="radio" name="accountType" value={v} checked={type === v} onChange={() => setType(v)} className="sr-only" />
                <strong className="block">{t}</strong><span className="text-xs text-muted">{d}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block"><span className="mb-1.5 block text-sm font-bold">Your name (optional)</span><input name="fullName" autoComplete="name" maxLength={120} value={name} onChange={e => setName(e.target.value)} className={field + " pl-4"} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-bold">{type === "company" ? "Work email" : "Email address"}</span><input name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" required maxLength={200} value={email} onChange={e => setEmail(e.target.value)} className={field + " pl-4"} /></label>
        {mode === "password" ? <PasswordField signup /> : <p className="text-xs leading-relaxed text-muted">Confirm your email using a secure link to create your account without a password.</p>}
        <button type="submit" className={primary} disabled={busy}>{busy ? <><Loader2 className="size-4 animate-spin" /> {magicPending ? "Sending link…" : "Creating account…"}</> : mode === "magic" ? <><Mail className="size-4" /> Send me a magic link</> : "Create account"}</button>
        <button type="button" disabled={busy} onClick={() => setMode(m => m === "magic" ? "password" : "magic")} className="min-h-10 w-full text-center text-sm font-bold text-brand hover:underline">{mode === "magic" ? "Create an account with password instead" : "Use a magic link instead"}</button>
      </form>
    </div>
  );
}
