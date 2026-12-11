"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ContactRow = {
  listing_id?: string; slug?: string; phone?: string; email?: string; website?: string; address?: string;
  lat?: string; lng?: string; cover?: string; cover_source?: string; socials?: Record<string, string>;
};

/** Fill-only import (empty fields only). The database function checks the companies.manage permission and backs rows up. */
export async function importContactBatch(rows: ContactRow[]) {
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 300) return { error: "Send between 1 and 300 rows." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("apply_contact_updates", { rows });
  if (error) return { error: error.message.includes("permission") ? "You don’t have permission to import companies." : "The import failed for this batch." };
  return { result: data as { rows: number; changed: number; not_found: number } };
}

export async function revalidateAfterImport() {
  revalidatePath("/companies", "layout");
  revalidatePath("/hotels", "layout");
  revalidatePath("/admin/companies");
}

const PHOTO_HOSTS = ["lh3.googleusercontent.com", "upload.wikimedia.org", "digital.ihg.com", "www.cialaresort.com", "demo.enkoroksafaricamp.com"];

/**
 * Copies imported cover photos (Google Maps etc.) into our own Supabase Storage so they keep working if the source link
 * expires. Runs a small batch per call; the admin page calls it repeatedly. Only known photo hosts are fetched.
 */
export async function copyImportedPhotos(): Promise<{ copied: number; failed: number; remaining: number; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { copied: 0, failed: 0, remaining: 0, error: "Sign in first." };
  const { data: perms } = await supabase.rpc("my_permissions");
  if (!((perms ?? []) as { permission: string }[]).some((p) => p.permission === "companies.manage")) return { copied: 0, failed: 0, remaining: 0, error: "You don’t have permission." };

  const own = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`;
  const pending = () => supabase.from("companies").select("id, cover_url", { count: "exact" }).not("cover_source", "is", null).not("cover_url", "is", null).eq("cover_copy_failed", false).not("cover_url", "like", `${own}%`);
  const { data: rows } = await pending().order("id").limit(12);
  let copied = 0, failed = 0;
  for (const r of rows ?? []) {
    const src = r.cover_url as string;
    try {
      const u = new URL(src);
      if (u.protocol !== "https:" || !PHOTO_HOSTS.includes(u.hostname)) throw new Error("host");
      const res = await fetch(src, { signal: AbortSignal.timeout(15000), redirect: "follow" });
      const type = (res.headers.get("content-type") ?? "").split(";")[0];
      if (!res.ok || !/^image\/(jpeg|png|webp|avif)$/.test(type)) throw new Error("bad response");
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2000 || buf.length > 5 * 1024 * 1024) throw new Error("size");
      const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : type === "image/avif" ? "avif" : "jpg";
      const path = `${user.id}/imported/${r.id}.${ext}`;
      const up = await supabase.storage.from("media").upload(path, buf, { contentType: type, upsert: true });
      if (up.error) throw up.error;
      const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      await supabase.from("companies").update({ cover_url: url }).eq("id", r.id);
      await supabase.from("hotels").update({ cover_url: url }).eq("company_id", r.id).eq("cover_url", src);
      copied++;
    } catch {
      // Keep the original link and flag it so the next batch moves on.
      await supabase.from("companies").update({ cover_copy_failed: true }).eq("id", r.id);
      failed++;
    }
  }
  const { count } = await pending().limit(1);
  revalidatePath("/companies", "layout");
  revalidatePath("/hotels", "layout");
  return { copied, failed, remaining: count ?? 0 };
}
