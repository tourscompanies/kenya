import { optimizeImages, richHtml } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

/** Renders editor content (or plain text from older listings) with the site's article styles. */
export function RichText({ html, className }: { html: string | null | undefined; className?: string }) {
  // Tables sit in a scroll box so wide ones never push the page sideways on phones
  const safe = optimizeImages(richHtml(html)).replace(/<table>/g, '<div class="rt-table"><table>').replace(/<\/table>/g, "</table></div>");
  if (!safe) return null;
  return <div className={cn("rich-text", className)} dangerouslySetInnerHTML={{ __html: safe }} />;
}
