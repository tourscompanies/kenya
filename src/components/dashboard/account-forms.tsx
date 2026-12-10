"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { updateProfile } from "@/app/actions/dashboard";
import { updatePassword } from "@/app/actions/auth";
import { FormNotice, TextField } from "./fields";

export function ProfileForm({ fullName, phone }: { fullName: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormNotice state={state} />
      <TextField name="fullName" label="Your name" defaultValue={fullName} />
      <TextField name="phone" label="Phone" type="tel" defaultValue={phone} />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save details"}</Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormNotice state={state ? { ok: !state.error, message: state.error ?? state.message } : undefined} />
      <TextField name="password" label="New password" type="password" autoComplete="new-password" minLength={8} required />
      <Button type="submit" disabled={pending}>{pending ? "Updating…" : "Update password"}</Button>
    </form>
  );
}
