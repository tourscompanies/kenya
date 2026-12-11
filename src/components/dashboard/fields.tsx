"use client";
import { useState } from "react";
import Image from "next/image";
import { ImageUp, Loader2, Trash2 } from "lucide-react";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import type { FormState } from "@/app/actions/dashboard";

type Base = { name: string; label: string; hint?: string; state?: FormState; className?: string };

function Err({ state, name }: { state?: FormState; name: string }) {
  const e = state?.errors?.[name]?.[0];
  return e ? <p className="mt-1 text-xs text-accent">{e}</p> : null;
}

export function TextField({ name, label, hint, state, className, ...rest }: Base & React.ComponentProps<"input">) {
  return (
    <div className={className}>
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} aria-invalid={!!state?.errors?.[name]} {...rest} />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <Err state={state} name={name} />
    </div>
  );
}

export function AreaField({ name, label, hint, state, className, ...rest }: Base & React.ComponentProps<"textarea">) {
  return (
    <div className={className}>
      <Label htmlFor={name}>{label}</Label>
      <Textarea id={name} name={name} aria-invalid={!!state?.errors?.[name]} {...rest} />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <Err state={state} name={name} />
    </div>
  );
}

export function SelectField({ name, label, hint, state, className, options, groups, ...rest }: Base & React.ComponentProps<"select"> & { options: [string | number, string][]; groups?: { label: string; options: [string | number, string][] }[] }) {
  return (
    <div className={className}>
      <Label htmlFor={name}>{label}</Label>
      <NativeSelect id={name} name={name} aria-invalid={!!state?.errors?.[name]} {...rest}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        {groups?.map((g) => (
          <optgroup key={g.label} label={g.label}>{g.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</optgroup>
        ))}
      </NativeSelect>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <Err state={state} name={name} />
    </div>
  );
}

export function FormNotice({ state }: { state: FormState }) {
  if (!state?.message) return null;
  return (
    <p className={`rounded-lg p-3 text-sm ${state.ok ? "bg-brand-mint text-brand-deep" : "bg-accent-soft text-[#b83300]"}`} role={state.ok ? "status" : "alert"}>
      {state.message}
    </p>
  );
}

/** Uploads an image to Supabase Storage (media/<user id>/…) and keeps its public URL in a hidden input. */
export function ImageUpload({ name, label, userId, defaultValue, aspect = "aspect-video" }: { name: string; label: string; userId: string; defaultValue?: string | null; aspect?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Label>{label}</Label>
      <input type="hidden" name={name} value={url} />
      <div className={`relative ${aspect} overflow-hidden rounded-xl border border-dashed border-input bg-[#f7f8f5]`}>
        {url ? (
          <>
            <Image src={url} alt="" fill sizes="400px" className="object-cover" />
            <button type="button" onClick={() => setUrl("")} className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-white/90 text-accent" aria-label="Remove image"><Trash2 className="size-4" /></button>
          </>
        ) : (
          <label className="absolute inset-0 grid cursor-pointer place-items-center text-center text-xs text-muted">
            <span>
              {busy ? <Loader2 className="mx-auto mb-1 size-6 animate-spin" /> : <ImageUp className="mx-auto mb-1 size-6" />}
              {busy ? "Uploading…" : "Choose an image (JPG, PNG or WebP, up to 5 MB)"}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 5 * 1024 * 1024) return setError("That image is over 5 MB.");
                setBusy(true);
                setError(null);
                const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
                const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
                const sb = createClient();
                const { error: upErr } = await sb.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
                setBusy(false);
                if (upErr) return setError("Upload failed. Please try again.");
                setUrl(sb.storage.from("media").getPublicUrl(path).data.publicUrl);
              }}
            />
          </label>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-accent">{error}</p>}
    </div>
  );
}

/** Several photos uploaded to Supabase Storage; URLs are kept one per line in a hidden field. */
export function MultiImageUpload({ name, label, userId, defaultValue = [], max = 12 }: { name: string; label: string; userId: string; defaultValue?: string[]; max?: number }) {
  const [urls, setUrls] = useState<string[]>(defaultValue.filter(Boolean));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Label>{label}</Label>
      <input type="hidden" name={name} value={urls.join("\n")} />
      <div className="grid grid-cols-3 gap-2">
        {urls.map((u, i) => (
          <div key={u} className="relative aspect-square overflow-hidden rounded-lg bg-[#f7f8f5]">
            <Image src={u} alt="" fill sizes="120px" className="object-cover" />
            <button type="button" onClick={() => setUrls((x) => x.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-white/90 text-accent" aria-label="Remove photo"><Trash2 className="size-3" /></button>
          </div>
        ))}
        {urls.length < max && (
          <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border border-dashed border-input bg-[#f7f8f5] text-center text-[11px] text-muted">
            <span>{busy ? <Loader2 className="mx-auto size-5 animate-spin" /> : <ImageUp className="mx-auto size-5" />}{busy ? "Uploading" : "Add photos"}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              disabled={busy}
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []).slice(0, max - urls.length);
                if (!files.length) return;
                setBusy(true);
                setError(null);
                const sb = createClient();
                const added: string[] = [];
                for (const file of files) {
                  if (file.size > 5 * 1024 * 1024) { setError(`${file.name} is over 5 MB and was skipped.`); continue; }
                  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
                  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
                  const { error: upErr } = await sb.storage.from("media").upload(path, file, { contentType: file.type });
                  if (upErr) { setError("Some photos failed to upload."); continue; }
                  added.push(sb.storage.from("media").getPublicUrl(path).data.publicUrl);
                }
                setUrls((x) => [...x, ...added]);
                setBusy(false);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-accent">{error}</p>}
    </div>
  );
}

export function CheckField({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
      <input type="checkbox" name={name} value="on" defaultChecked={defaultChecked} className="mt-0.5 size-4 accent-[#0d9482]" />
      <span><span className="font-semibold">{label}</span>{hint && <span className="block text-xs text-muted">{hint}</span>}</span>
    </label>
  );
}
