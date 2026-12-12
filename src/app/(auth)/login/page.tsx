import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Compass } from "lucide-react";
import { LoginForm } from "@/components/site/auth-forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-mint px-3 py-1 text-xs font-bold text-brand">👋 Karibu tena</span>
      <h1 className="mt-3 text-[30px] font-extrabold leading-tight tracking-[-0.02em]">Welcome back</h1>
      <p className="mb-7 mt-1.5 text-[15px] text-muted">Sign in to your trips, saved companies, listings and enquiries.</p>
      <LoginForm next={sp.next} linkError={sp.error === "link"} />

      <div className="my-7 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-line" /> New here? <span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid gap-2.5">
        <Link href={`/signup?type=customer${sp.next ? `&next=${encodeURIComponent(sp.next)}` : ""}`} className="group flex items-center gap-3 rounded-2xl border border-line p-3.5 transition hover:border-brand hover:bg-brand-mint/50">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-mint text-brand"><Compass className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <strong className="block text-sm">Plan a trip</strong>
            <span className="text-xs text-muted">Free traveller account: save companies and track enquiries</span>
          </span>
          <ArrowRight className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
        </Link>
        <Link href="/get-listed" className="group flex items-center gap-3 rounded-2xl border border-line p-3.5 transition hover:border-accent hover:bg-accent-soft/60">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Building2 className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <strong className="block text-sm">Get listed</strong>
            <span className="text-xs text-muted">List your tourism business for free</span>
          </span>
          <ArrowRight className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
        </Link>
      </div>
    </>
  );
}
