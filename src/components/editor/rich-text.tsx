import { optimizeImages, richHtml } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

/** Renders editor content (or plain text from older listings) with the site's article styles. */
export function RichText({ html, className }: { html: string | null | undefined; className?: string }) {
  const safe = optimizeImages(richHtml(html));
  if (!safe) return null;
  return <div className={cn("rich-text", className)} dangerouslySetInnerHTML={{ __html: safe }} />;
}
