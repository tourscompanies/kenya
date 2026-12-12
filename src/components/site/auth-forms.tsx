"use client";
import { useActionState, useState } from "react";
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
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Notice state={state} />
      <Notice state={resetState} />
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
      <button type="submit" formAction={resetAction} formNoValidate disabled={resetPending} className="min-h-11 w-full text-center text-[13px] font-bold text-brand hover:underline">
        Forgot your password? Email me a reset link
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
