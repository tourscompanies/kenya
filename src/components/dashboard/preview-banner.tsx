import Link from "next/link";
import { Eye, LogOut, Repeat } from "@/lib/icons";
import { endPreview } from "@/app/actions/preview";

/** Shown to staff on the company dashboard: who they are previewing, or how to pick a company. */
export function PreviewBanner({ company }: { company: { name: string; slug: string } | null }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-[linear-gradient(120deg,#075e53,#0d9482)] px-4 py-3 text-white shadow-[0_10px_30px_-16px_#075e53]">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15"><Eye className="size-5" /></span>
      <div className="min-w-0 flex-1">
        {company ? (
          <>
            <p className="text-sm font-extrabold">Previewing {company.name}</p>
            <p className="text-xs text-white/80">You see this dashboard exactly as the owner does. It’s read-only: nothing you save here is changed.</p>
          </>
        ) : (
          <>
            <p className="text-sm font-extrabold">Admin preview</p>
            <p className="text-xs text-white/80">Pick any company to see its dashboard as the owner does. Below is what a new business sees before creating a profile.</p>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link prefetch={false} href="/admin/companies" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-[14px] font-bold text-brand-deep hover:bg-brand-mint"><Repeat className="size-4" /> {company ? "Switch company" : "Choose a company"}</Link>
        {company && (
          <form action={endPreview}>
            <button className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-[14px] font-bold ring-1 ring-white/25 hover:bg-white/20"><LogOut className="size-4" /> Exit preview</button>
          </form>
        )}
      </div>
    </div>
  );
}
