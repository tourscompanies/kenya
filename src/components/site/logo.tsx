import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Brand logo. `light` uses the white version for dark backgrounds. */
export function Logo({ light = false, className, size = "md" }: { light?: boolean; className?: string; size?: "sm" | "md" | "lg" }) {
  const h = { sm: "h-10", md: "h-11 md:h-[52px]", lg: "h-16" }[size];
  return (
    <Link href="/" className={cn("flex shrink-0 items-center", className)} aria-label="Tour Companies in Kenya, homepage">
      <Image
        src={light ? "/brand/logo-white.webp" : "/brand/logo.webp"}
        alt="Tour Companies in Kenya"
        width={460}
        height={168}
        priority={!light}
        className={cn("w-auto", h)}
      />
    </Link>
  );
}
