/*
 * Some package covers are stored as base64 "data:" URLs (about 100 KB each). Sending those to the
 * browser made pages 1–2.5 MB and trips slow to open on phones. Pages use a short image address
 * instead; /media/cover/[id]/[file] serves the stored bytes as a real, long-cached image.
 *
 * Do NOT use this in edit forms: they must keep the stored value so saving does not lose the photo.
 */
const EXT: Record<string, string> = { "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif", "image/svg+xml": "svg" };

/** Short, stable fingerprint of the stored image so the address changes when the photo does. */
function fingerprint(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 7) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return ((h >>> 0).toString(36) + s.length.toString(36)).slice(0, 12);
}

export function coverSrc(id: string | null | undefined, url: string | null | undefined): string | null {
  if (!url) return null;
  if (!id || !url.startsWith("data:image/")) return url;
  const mime = url.slice(5, url.indexOf(";"));
  return `/media/cover/${id}/${fingerprint(url)}.${EXT[mime] ?? "jpg"}`;
}

/** Replaces embedded covers in a list of package rows (each with id and cover_url). */
export function withCovers<T extends { id?: string | null; cover_url?: string | null }>(rows: T[] | null | undefined): T[] {
  return (rows ?? []).map((r) => (r.cover_url?.startsWith("data:image/") ? { ...r, cover_url: coverSrc(r.id, r.cover_url) } : r));
}
