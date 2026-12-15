"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FileDown, Loader2 } from "@/lib/icons";
import { cn } from "@/lib/utils";

/**
 * "Download PDF itinerary". Signed-out visitors are sent to sign in by the download route and come back with
 * ?download=1, which starts the download automatically.
 */
export function ItineraryDownload({ slug, className, variant = "solid", label = "Download itinerary (PDF)" }: { slug: string; className?: string; variant?: "solid" | "outline" | "light"; label?: string }) {
  const href = `/api/itinerary/${encodeURIComponent(slug)}`;
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (params.get("download") !== "1") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("download");
    window.history.replaceState(null, "", url.toString());
    window.location.href = href;
  }, [params, href]);

  return (
    <a
      href={href}
      onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 6000); }}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition",
        variant === "solid" && "bg-ink text-white hover:bg-brand-deep",
        variant === "outline" && "border border-line bg-white text-ink hover:border-brand hover:text-brand-deep",
        variant === "light" && "bg-white/95 text-ink hover:bg-white",
        className,
      )}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
      {busy ? "Preparing PDF…" : label}
    </a>
  );
}
