import Image from "next/image";
import Link from "next/link";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

/** Centred page header on a photo, with breadcrumbs, title and intro. Extra content (buttons, chips) goes below. */
export function PageHero({ crumb, title, text, image, children }: { crumb: Crumb[]; title: string; text?: string; image?: string | null; children?: React.ReactNode }) {
  const bg = image ?? "/hero/hero-safari-2000.webp";
  return (
    <section className="wrap pt-5">
      <div className="relative isolate overflow-hidden rounded-[28px] px-5 py-11 text-center text-white shadow-[0_24px_50px_-30px_#0b2a1c99] md:px-12 md:py-16">
        <Image src={bg} alt="" fill priority sizes="(max-width:1400px) 100vw, 1400px" className="-z-20 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#075e53e0_0%,#075e53c7_50%,#075e53eb_100%)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,#075e5300_0%,#04302a66_100%)]" />
        <div className="mx-auto flex max-w-[820px] flex-col items-center">
          <Breadcrumbs items={crumb} tone="dark" />
          <h1 className="mt-5 text-[clamp(30px,4vw,52px)] font-bold leading-[1.1] tracking-[-0.02em] [text-shadow:0_2px_20px_#00000033]">{title}</h1>
          {text && <p className="mt-3 max-w-[640px] text-[15px] leading-relaxed text-white/90 md:text-base">{text}</p>}
          {children && <div className="flex w-full flex-col items-center [&>div]:justify-center">{children}</div>}
        </div>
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
