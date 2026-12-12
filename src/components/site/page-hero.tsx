import Image from "next/image";
import Link from "next/link";

export function PageHero({ crumb, title, text, image, children }: { crumb: { href?: string; label: string }[]; title: string; text?: string; image?: string | null; children?: React.ReactNode }) {
  const bg = image ?? "https://images.unsplash.com/photo-1745526220488-6d7b179ac084?auto=format&fit=crop&w=1800&q=70";
  return (
    <section className="wrap pt-5">
      <div className="relative isolate overflow-hidden rounded-[28px] px-6 py-10 text-white shadow-[0_24px_50px_-30px_#0b2a1c99] md:px-12 md:py-14">
        <Image src={bg} alt="" fill priority sizes="(max-width:1400px) 100vw, 1400px" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#075e53f2_0%,#075e53cc_38%,#075e5340_75%,#075e531a)]" />
        <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-white/75" aria-label="Breadcrumb">
          <Link href="/" className="tap hover:text-white">Home</Link>
          {crumb.map((c) => (
            <span key={c.label} className="flex items-center gap-1.5"><span className="opacity-50">/</span>{c.href ? <Link href={c.href} className="tap hover:text-white">{c.label}</Link> : <span className="text-white">{c.label}</span>}</span>
          ))}
        </nav>
        <h1 className="mt-4 max-w-[760px] text-[clamp(30px,3.8vw,50px)] font-bold leading-[1.1] tracking-[-0.02em]">{title}</h1>
        {text && <p className="mt-3 max-w-[600px] text-[15px] leading-relaxed text-white/85">{text}</p>}
        {children}
      </div>
    </section>
  );
}

export function SectionTitle({ eyebrow, title, link }: { eyebrow?: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 className="mt-1.5 text-[clamp(24px,2.6vw,34px)] font-extrabold">{title}</h2>
      </div>
      {link && <Link href={link.href} className="tap text-[13px] font-extrabold text-brand hover:underline">{link.label} →</Link>}
    </div>
  );
}
