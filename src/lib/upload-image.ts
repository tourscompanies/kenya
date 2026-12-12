/** Uploads one image through /api/media/upload, which shrinks it before storing. Returns its public URL. */
export async function uploadImage(file: File, prefix?: string): Promise<{ url: string } | { error: string }> {
  if (file.size > 15 * 1024 * 1024) return { error: `${file.name} is over 15 MB.` };
  const fd = new FormData();
  fd.append("file", file);
  if (prefix) fd.append("prefix", prefix);
  try {
    const r = await fetch("/api/media/upload", { method: "POST", body: fd });
    const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
    return j.url ? { url: j.url } : { error: j.error ?? "Upload failed. Please try again." };
  } catch {
    return { error: "Upload failed. Check your connection and try again." };
  }
}
