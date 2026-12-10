import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("flex shrink-0 items-center gap-2.5", className)} aria-label="Tour Companies Kenya homepage">
      <span className="grid size-[43px] place-items-center rounded-full bg-brand">
        <svg viewBox="0 0 40 40" fill="none" className="size-8" aria-hidden>
          <circle cx="20" cy="14" r="8" fill="#CF2028" />
          <path d="M2 29 13 17l7 8 8-13 10 17H2Z" fill="#118743" stroke="#fff" strokeWidth="1.4" />
          <path d="M6 33h28" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
      <span>
        <strong className={cn("block text-[17px] font-extrabold leading-tight tracking-[-0.05em]", light && "text-white")}>Tour Companies</strong>
        <small className={cn("block text-[10px] font-bold tracking-[0.19em]", light ? "text-[#f3b0b3]" : "text-accent")}>KENYA</small>
      </span>
    </Link>
  );
}
