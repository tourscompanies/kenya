import Link from "next/link";
import { FileDown } from "@/lib/icons";
import { cn } from "@/lib/utils";

/**
 * Opens the designed itinerary page, where travellers print or save it as a PDF.
 * Signed-out visitors are sent to sign in by that page and come straight back.
 */
export function ItineraryDownload({ slug, className, variant = "solid", label = "Itinerary (PDF)" }: { slug: string; className?: string; variant?: "solid" | "outline" | "light"; label?: string }) {
  return (
    <Link
      prefetch={false}
      href={`/itinerary/${encodeURIComponent(slug)}`}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition",
        variant === "solid" && "bg-ink text-white hover:bg-brand-deep",
        variant === "outline" && "border border-line bg-white text-ink hover:border-brand hover:text-brand-deep",
        variant === "light" && "bg-white/95 text-ink hover:bg-white",
        className,
      )}
    >
      <FileDown className="size-4" />
      {label}
    </Link>
  );
}
