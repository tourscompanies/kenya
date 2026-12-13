import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Brand logo. On dark backgrounds (`light`) it sits on a white badge so the teal and orange stay readable. */
export function Logo({ light = false, className, size = "md" }: { light?: boolean; className?: string; size?: "sm" | "md" | "lg" | "header" }) {
  const h = { sm: "h-10", header: "h-6 min-[375px]:h-8 md:h-11 xl:h-[52px]", md: "h-11 md:h-[52px]", lg: "h-14" }[size];
  return (
    <Link href="/" translate="no" className={cn("notranslate","flex shrink-0 items-center", light && "w-fit rounded-2xl bg-white px-3 py-2 shadow-[0_8px_24px_-12px_#0006]", className)} aria-label="Tour Companies in Kenya, homepage">
      <Image src="/brand/logo.webp" alt="Tour Companies in Kenya" width={754} height={282} unoptimized loading={light ? "lazy" : "eager"} className={cn("block w-auto max-w-none object-contain", h)} />
    </Link>
  );
}
