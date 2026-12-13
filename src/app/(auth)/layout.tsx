import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Compass, Heart, Mail, MapPin, ShieldCheck } from "@/lib/icons";
import { Logo } from "@/components/site/logo";

export const metadata: Metadata = { robots: { index: false, follow: false } };

function TravelPanel() {
  return (
    <aside className="relative isolate hidden min-w-0 flex-col items-center justify-center overflow-hidden bg-brand-deep px-10 py-12 text-white lg:flex">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_35%,#0d9482_0%,#075e53_65%)]" />
      <div aria-hidden="true" className="relative mx-auto mb-10 flex aspect-[4/3] w-full max-w-[360px] items-center justify-center">
        <div className="absolute left-1/2 top-1/2 size-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-white/5" />
        <div className="absolute left-1/2 top-1/2 size-[66%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15" />
        <div className="relative z-10 w-[65%] rounded-xl bg-white p-4 text-[#18332c] shadow-[0_18px_45px_-15px_#022c26aa]">
          <div className="flex items-center gap-1.5 border-b border-[#e7efeb] pb-3"><span className="size-2 rounded-full bg-accent" /><span className="size-2 rounded-full bg-[#e9bd54]" /><span className="size-2 rounded-full bg-brand" /><span className="ml-auto h-1.5 w-12 rounded-full bg-[#e1ebe6]" /></div>
          <p className="mt-3 text-sm font-bold">Your travel dashboard</p>
          {([[Compass, "Explore Kenya"], [Heart, "Saved companies"], [Mail, "Your enquiries"]] as const).map(([Icon, label]) => (
            <div key={label} className="mt-2 flex items-center gap-2 rounded-lg bg-[#f2f7f5] p-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-brand-mint text-brand"><Icon className="size-4" /></span>
              <span className="min-w-0 text-[11px] font-semibold">{label}</span>
              <ArrowRight className="ml-auto size-3 shrink-0 text-brand" />
            </div>
          ))}
        </div>
        <div className="absolute left-[3%] top-[18%] z-20 grid size-12 place-items-center rounded-full border-4 border-[#b9e1d7] bg-white text-brand shadow-lg"><MapPin className="size-5" /></div>
        <div className="absolute bottom-[12%] right-[1%] z-20 grid size-12 place-items-center rounded-full border-4 border-[#ffdac8] bg-white text-accent shadow-lg"><Building2 className="size-5" /></div>
      </div>
      <div className="mx-auto max-w-[340px] text-center">
        <h2 className="text-2xl font-bold leading-tight tracking-tight">Your journey starts here.</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#d4ece6]">Discover local travel companies, manage your enquiries and grow your tourism business — all in one place.</p>
        <div className="mt-6 flex items-center justify-center gap-1.5" aria-hidden="true"><span className="h-1.5 w-6 rounded-full bg-[#ffb98e]" /><span className="size-1.5 rounded-full bg-white/35" /><span className="size-1.5 rounded-full bg-white/35" /></div>
      </div>
    </aside>
  );
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#edf2f0] px-0 py-0 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <div className="grid w-full max-w-[1040px] min-w-0 overflow-hidden bg-white sm:rounded-2xl sm:border sm:border-[#dce5e1] sm:shadow-[0_24px_65px_-38px_#173d334d] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="flex min-h-dvh min-w-0 flex-col justify-center px-5 py-8 sm:min-h-0 sm:px-10 sm:py-10 lg:px-12 xl:px-16">
          <div className="mx-auto w-full max-w-[360px] min-w-0">
            <Logo size="md" className="mb-7 w-fit max-w-full [&_img]:max-w-full" />
            {children}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-t border-line pt-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1"><ShieldCheck className="size-3.5 text-brand" /> Secure sign-in</span>
              <Link href="/" className="font-semibold text-brand hover:underline">Back to website</Link>
            </div>
          </div>
        </section>
        <TravelPanel />
      </div>
    </main>
  );
}
