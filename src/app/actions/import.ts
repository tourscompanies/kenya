"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA } from "@/lib/supabase/public";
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
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/companies", "layout");
  revalidatePath("/hotels", "layout");
  revalidatePath("/admin/companies");
}

const PHOTO_HOSTS = ["lh3.googleusercontent.com", "upload.wikimedia.org", "digital.ihg.com", "www.cialaresort.com", "demo.enkoroksafaricamp.com", "kaao.co.ke"];

/**
 * Copies imported cover photos (Google Maps etc.) into our own Supabase Storage so they keep working if the source link
 * expires. Runs a small batch per call; the admin page calls it repeatedly. Only known photo hosts are fetched.
 */
export async function copyImportedPhotos(retryFailed = false): Promise<{ copied: number; failed: number; remaining: number; error?: string; lastError?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { copied: 0, failed: 0, remaining: 0, error: "Sign in first." };
  const { data: perms } = await supabase.rpc("my_permissions");
  if (!((perms ?? []) as { permission: string }[]).some((p) => p.permission === "companies.manage")) return { copied: 0, failed: 0, remaining: 0, error: "You don’t have permission." };

  const own = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL}/storage/v1/object/public/`;
  if (retryFailed) {
    await supabase.from("companies").update({ cover_copy_failed: false }).eq("cover_copy_failed", true);
    await supabase.from("companies").update({ logo_copy_failed: false }).eq("logo_copy_failed", true);
  }
  // Covers first, then logos (e.g. KAAO member logos). Both are copied into our storage so they never break.
  const pendingCovers = () => supabase.from("companies").select("id, cover_url", { count: "exact" }).not("cover_source", "is", null).not("cover_url", "is", null).eq("cover_copy_failed", false).not("cover_url", "like", `${own}%`);
  const pendingLogos = () => supabase.from("companies").select("id, logo_url", { count: "exact" }).like("logo_url", "https://kaao.co.ke/%").eq("logo_copy_failed", false);
  const { data: coverRows } = await pendingCovers().order("id").limit(12);
  const field: "cover_url" | "logo_url" = coverRows?.length ? "cover_url" : "logo_url";
  const rows = (coverRows?.length ? coverRows : (await pendingLogos().order("id").limit(12)).data ?? []) as { id: string; cover_url?: string; logo_url?: string }[];
  let copied = 0, failed = 0, lastError: string | undefined;
  for (const r of rows) {
    const src = (r[field] ?? "") as string;
    try {
      const u = new URL(src);
      if (u.protocol !== "https:" || !PHOTO_HOSTS.includes(u.hostname)) throw new Error("host");
      const res = await fetch(src, {
        signal: AbortSignal.timeout(20000), redirect: "follow", cache: "no-store",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; TourCompaniesKenya/1.0; +https://www.tourcompaniesinkenya.co.ke)", Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8" },
      });
      const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      if (!res.ok) throw new Error(`download ${res.status}`);
      if (!/^image\/(jpeg|jpg|png|webp|avif|gif)$/.test(type)) throw new Error(`not an image (${type || "no type"})`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 300 || buf.length > 5 * 1024 * 1024) throw new Error(`size ${buf.length}`);
      const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : type === "image/avif" ? "avif" : type === "image/gif" ? "gif" : "jpg";
      const path = `${user.id}/imported/${field === "logo_url" ? "logo-" : ""}${r.id}-${Date.now().toString(36)}.${ext}`;
      const up = await supabase.storage.from("media").upload(path, buf, { contentType: type === "image/jpg" ? "image/jpeg" : type, upsert: false });
      if (up.error) throw new Error(`upload: ${up.error.message}`);
      const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      const { error: upd } = await supabase.from("companies").update({ [field]: url }).eq("id", r.id);
      if (upd) throw new Error(`save: ${upd.message}`);
      if (field === "cover_url") await supabase.from("hotels").update({ cover_url: url }).eq("company_id", r.id).eq("cover_url", src);
      copied++;
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      console.error("copyImportedPhotos", field, r.id, lastError);
      // Keep the original link and flag it so the next batch moves on.
      await supabase.from("companies").update(field === "cover_url" ? { cover_copy_failed: true } : { logo_copy_failed: true }).eq("id", r.id);
      failed++;
    }
  }
  const [{ count: c1 }, { count: c2 }] = await Promise.all([pendingCovers().limit(1), pendingLogos().limit(1)]);
  revalidateTag(PUBLIC_DATA);
  revalidatePath("/companies", "layout");
  revalidatePath("/hotels", "layout");
  return { copied, failed, remaining: (c1 ?? 0) + (c2 ?? 0), lastError };
}
