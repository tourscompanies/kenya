import Link from "next/link";

export function PageHero({ crumb, title, text, image, children }: { crumb: { href?: string; label: string }[]; title: string; text?: string; image?: string | null; children?: React.ReactNode }) {
  const bg = image ?? "https://images.unsplash.com/photo-1745526220488-6d7b179ac084?auto=format&fit=crop&w=1600&q=70";
  return (
    <section className="bg-cover bg-center pb-12 pt-10 text-white md:pb-14" style={{ backgroundImage: `linear-gradient(90deg,#064823ed,#06482390),url('${bg}')` }}>
      <div className="wrap">
        <nav className="text-xs text-[#e0f1e5]" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          {crumb.map((c) => (
            <span key={c.label}> / {c.href ? <Link href={c.href}>{c.label}</Link> : <span>{c.label}</span>}</span>
          ))}
        </nav>
        <h1 className="my-3 text-[clamp(34px,4.6vw,58px)] font-extrabold">{title}</h1>
        {text && <p className="max-w-[680px] text-[#e8f5ec]">{text}</p>}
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
      {link && <Link href={link.href} className="text-[13px] font-extrabold text-brand hover:underline">{link.label} →</Link>}
    </div>
  );
}
