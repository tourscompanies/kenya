import Link from "next/link";
import { BadgeCheck } from "lucide-react";

/** Shown on listings that no business account manages yet. */
export function ClaimCard({ slug, name }: { slug: string; name: string }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-brand/40 bg-brand-mint/50 p-5">
      <p className="flex items-center gap-2 font-extrabold"><BadgeCheck className="size-5 text-brand" /> Is this your business?</p>
      <p className="mt-1 text-sm text-[#46564d]">Claim {name} to update its details, add photos and packages, and receive enquiries in your dashboard. It’s free.</p>
      <Link href={`/claim/${slug}`} className="mt-3 inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-[#0c7037]">Claim this listing</Link>
    </div>
  );
}
