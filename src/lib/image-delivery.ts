/** Local company photos are extracted to small WebP files at build time.
 * Bypass the runtime image encoder for those files and small static artwork.
 * Remote originals still receive responsive Next.js optimization.
 */
export function isPrebuiltImage(src?: string | null): boolean {
  // Partner tour photos load straight from Viator's image servers (never copied or resized by us).
  if (src && /^https:\/\/(?:dynamic-)?media\.tacdn\.com\//.test(src)) return true;
  return !!src && /^\/(?:company-assets\/[^?#]+\.webp|flags\/[^?#]+\.(?:svg|webp|png)|avatars\/[^?#]+\.webp|brand\/logo\.webp)(?:[?#].*)?$/i.test(src);
}
