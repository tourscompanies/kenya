import { getCategories } from "@/lib/queries";
import Link from "next/link";
import { SocialIcon } from "./social-icon";
import type { ReactNode } from "react";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";
import { CONTACT_EMAIL, CONTACT_PHONE, categoryHref } from "@/lib/utils";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { BadgeCheck, Mail, MessageCircle, ShieldCheck, type LucideIcon } from "@/lib/icons";

const LEGAL = [
  ["/terms-and-conditions", "Terms and conditions"],
  ["/privacy-policy", "Privacy policy"],
  ["/cookie-policy", "Cookie policy"],
  ["/disclaimer", "Disclaimer"],
  ["/refund-policy", "Cancellation and refunds"],
  ["/review-policy", "Review policy"],
  ["/affiliate-disclosure", "Affiliate disclosure"],
  ["/copyright-policy", "Copyright"],
  ["/complaints", "Complaints"],
] as const;
const FIXED = new Set(["about-us", "how-it-works", "faq", "contact-us", "partner-with-us", "responsible-tourism", "list-your-business", "advertise", "listing-policy", "verification-policy", ...LEGAL.map(([h]) => h.slice(1))]);

type L = [href: string, label: string, external?: boolean];

/** Payment marks shown in the footer (Visa and Mastercard from Coloured Icons, Amex from Simple Icons). */
const PAYMENTS: [file: string, label: string][] = [["visa.svg", "Visa"], ["mastercard.svg", "Mastercard"], ["amex.svg", "American Express"], ["mpesa.png", "M-Pesa"]];
const SITE_SHARE = encodeURIComponent("https://www.tourcompaniesinkenya.co.ke");
const SHARE_TEXT = encodeURIComponent("Find trusted tour companies, safari packages and itineraries in Kenya");
const SHARE: [network: string, label: string, href: string][] = [
  ["whatsapp", "Share on WhatsApp", `https://wa.me/?text=${SHARE_TEXT}%20${SITE_SHARE}`],
  ["facebook", "Share on Facebook", `https://www.facebook.com/sharer/sharer.php?u=${SITE_SHARE}`],
  ["x", "Share on X", `https://x.com/intent/post?url=${SITE_SHARE}&text=${SHARE_TEXT}`],
  ["linkedin", "Share on LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${SITE_SHARE}`],
  ["telegram", "Share on Telegram", `https://t.me/share/url?url=${SITE_SHARE}&text=${SHARE_TEXT}`],
];
const COLUMNS: { title: string; links: L[] }[] = [
  { title: "Explore", links: [
    ["/companies", "All tour companies"],
    ["/packages", "Travel packages"],
    ["/itineraries", "Itineraries"],
    ["/itinerary-builder", "Itinerary builder"],
    ["/shop", "Safari shop"],
    ["/hotels", "Hotels & lodges"],
    ["/car-hire", "Car hire"],
    ["/counties", "Counties"],
  ] },
  { title: "For travellers", links: [
    ["/companies", "Find a company"],
    ["/packages", "Compare packages"],
    ["/experts", "Travel experts"],
    ["/top-100-companies", "Top 100 companies"],
    ["https://www.tra.go.ke/", "Licence information", true],
  ] },
  { title: "For businesses", links: [
    ["/get-listed", "Get listed"],
    ["/for-businesses", "How listings work"],
    ["/pricing", "Pricing & featured plans"],
    ["/badge", "Featured partner badge"],
    ["/top-100-companies", "Claim a top rank"],
    ["/list-your-business", "Why list with us"],
    ["/advertise", "Advertise with us"],
    ["/listing-policy", "Listing policy"],
    ["/verification-policy", "Verification policy"],
    ["/login", "Sign in"],
  ] },
  { title: "Company", links: [
    ["/about-us", "About us"],
    ["/how-it-works", "How it works"],
    ["/faq", "FAQ"],
    ["/contact-us", "Contact us"],
    ["/partner-with-us", "Partner with us"],
    ["/partners", "Our partners"],
    ["/responsible-tourism", "Responsible tourism"],
    ["/blog", "Travel guides"],
  ] },
];

const TRUST: [LucideIcon, string, ReactNode][] = [
  [BadgeCheck, "No booking fees", "Travellers never pay us to enquire or book."],
  [MessageCircle, "Talk to operators directly", "Your enquiry goes straight to the business."],
  [ShieldCheck, "Check the licence first", <>A listing is not proof of licensing. Confirm with the <a href="https://www.tra.go.ke/" target="_blank" rel="noopener" className="font-semibold text-white underline decoration-white/40 underline-offset-2 hover:decoration-current hover:text-accent focus-visible:text-accent">Tourism Regulatory Authority</a> before booking.</>],
];

const linkCls = "group flex items-start gap-2 py-1.5 text-[14px] leading-relaxed text-[#cfe2dd] transition hover:text-accent focus-visible:text-accent";
const dashCls = "mt-[0.62em] h-px w-3 shrink-0 bg-[#6fd0bf] transition-colors group-hover:bg-accent group-focus-visible:bg-accent";

function FooterLink({ href, label, external }: { href: string; label: string; external?: boolean }) {
  const body = (
    <>
      <span className={dashCls} aria-hidden="true" />
      <span className="transition group-hover:translate-x-0.5">{label}</span>
      
    </>
  );
  return external
    ? <a className={linkCls} href={href} target="_blank" rel="noopener">{body}</a>
    : <Link prefetch={false} className={linkCls} href={href}>{body}</Link>;
}

function ColTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-3 flex items-center gap-2 whitespace-nowrap text-[16px] font-extrabold text-white">
      <span className="h-[3px] w-5 rounded-full bg-accent" aria-hidden />
      {children}
    </h3>
  );
}

export async function Footer() {
  const supabase = await createClient();
  const [{ data: extra }, cats] = await Promise.all([
    supabase.from("pages").select("slug, title").eq("status", "published").eq("show_in_footer", true).order("sort").order("title").limit(8),
    getCategories(),
  ]);
  // Pages ticked "show in footer" in Admin, other than the ones already linked below
  const pages = (extra ?? []).filter((p) => !FIXED.has(p.slug));
  return (
    <footer className="relative mt-16 overflow-hidden bg-[radial-gradient(1200px_500px_at_10%_-10%,#0d948233,transparent_60%),linear-gradient(180deg,#075e53,#06493f)] text-[#d0e0d2]">
      {/* Trust strip */}
      <div className="border-b border-white/10">
        <div className="wrap grid gap-3 py-6 md:grid-cols-3">
          {TRUST.map(([Icon, title, text]) => (
            <div key={title} className="flex items-start gap-3.5 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand shadow-[0_6px_16px_-8px_#00000080]"><Icon className="size-5" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-white">{title}</span>
                <span className="mt-0.5 block text-[14px] leading-snug text-[#b9d0ca]">{text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="wrap pt-8 md:pt-10">
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 xl:grid-cols-[1.4fr_1.15fr_1fr_1.05fr_1.1fr_1fr] xl:gap-6">
          <div className="col-span-2 md:col-span-3 xl:col-span-1">
            <Logo size="lg" className="w-fit max-w-full [&_img]:max-w-full [&_img]:object-contain [&_img]:brightness-0 [&_img]:invert" />
            <p className="mt-4 max-w-[300px] text-[14px] leading-relaxed text-[#b9d0ca]">
              An independent directory connecting travellers with tour companies, safari operators and travel agencies across Kenya.
            </p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="mt-3 flex min-w-0 items-start gap-2 text-[14px] font-medium text-[#cfe2dd] hover:text-white"><Mail className="mt-0.5 size-4 shrink-0 text-[#6fd0bf]" aria-hidden /><span className="min-w-0 [overflow-wrap:anywhere]">{CONTACT_EMAIL}</span></a>
            <a href={`tel:${CONTACT_PHONE}`} className="mt-2 block text-[14px] font-medium text-[#cfe2dd] hover:text-accent">{CONTACT_PHONE}</a>
            <div className="mt-5 max-w-[380px] rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
              <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-white"><Mail className="size-4 text-[#6fd0bf]" aria-hidden /> Travel ideas in your inbox</h3>
              <NewsletterForm />
            </div>
          </div>
          <nav aria-label="Categories">
            <ColTitle>Categories</ColTitle>
            {(cats ?? []).map((c) => (
              <Link prefetch={false} key={c.slug} className={linkCls} href={categoryHref(c.slug)}>
                <span className={dashCls} aria-hidden="true" />
                <span className="transition group-hover:translate-x-0.5">{c.name} in Kenya</span>
              </Link>
            ))}
          </nav>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <ColTitle>{col.title}</ColTitle>
              {col.links.map(([href, label, external]) => <FooterLink key={label} href={href} label={label} external={external} />)}
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-6 border-t border-white/10 pt-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2.5 text-[13px] font-bold uppercase tracking-[0.12em] text-[#9fe3d2]">Pay securely with</p>
            <ul className="flex flex-wrap gap-2" aria-label="Payment methods we accept">
              {PAYMENTS.map(([file, label]) => (
                <li key={file} className="grid h-11 w-[76px] place-items-center rounded-xl bg-white px-2 shadow-[0_6px_16px_-10px_#00000080] ring-1 ring-white/20">
                  {/* eslint-disable-next-line @next/next/no-img-element -- small static payment logo */}
                  <img src={`/payments/${file}`} alt={label} title={label} width={60} height={28} loading="lazy" className="h-7 w-auto max-w-[60px] object-contain" />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2.5 text-[13px] font-bold uppercase tracking-[0.12em] text-[#9fe3d2] md:text-right">Share Tour Companies in Kenya</p>
            <ul className="flex flex-wrap gap-2 md:justify-end" aria-label="Share this website">
              {SHARE.map(([network, label, href]) => (
                <li key={network}>
                  <a href={href} target="_blank" rel="noopener" aria-label={label} title={label}
                    className="grid size-11 place-items-center rounded-full bg-white shadow-[0_6px_16px_-10px_#00000080] ring-1 ring-white/20 transition hover:-translate-y-0.5 hover:ring-[#9fe3d2]">
                    <SocialIcon network={network} size={24} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <nav className="mt-6 flex flex-wrap gap-1.5 border-t border-white/10 pt-6 text-[14px]" aria-label="Legal">
          {[...LEGAL, ...pages.map((p) => [`/${p.slug}`, p.title] as const)].map(([href, label]) => (
            <Link prefetch={false} key={href} href={href} className="rounded-full bg-white/[0.05] px-3 py-1.5 text-[#c3d6c6] ring-1 ring-white/10 transition hover:bg-white/15 hover:text-accent focus-visible:text-accent">{label}</Link>
          ))}
        </nav>
        <p className="mt-5 text-center text-xs text-[#c3d6c6]">
          Tour Companies in Kenya started as a simple side project. Built by{" "}
          <a className="underline transition-colors hover:text-accent focus-visible:text-accent" href="https://web.facebook.com/vanuelotenyo">@Vanuel Otenyo</a>. Brought to you by{" "}
          <a className="underline transition-colors hover:text-accent focus-visible:text-accent" href="https://web.facebook.com/arlingtonstudiosdesigners">Arlington Studios</a>.
        </p>
        <div className="mt-2 grid items-center justify-items-center gap-3 text-center text-[14px] text-[#a8c2bb] lg:grid-cols-[1fr_auto_1fr]">
          <span className="lg:col-start-2">© {new Date().getFullYear()} Tour Companies in Kenya. Made in Kenya.</span>
          <div className="lg:justify-self-end">
            <LanguageSwitcher variant="full" dark align="end" />
          </div>
        </div>
      </div>
      {/* Illustrated Kenya skyline: decorative, full width, sits on the very bottom edge */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/kenya-tourism-footer.svg" alt="" aria-hidden width={1944} height={171} loading="lazy" decoding="async" className="mt-6 block h-auto w-full select-none" />
    </footer>
  );
}
