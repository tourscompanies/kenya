import Link from "next/link";
import { Logo } from "./logo";
import { NewsletterForm } from "./newsletter-form";
import { categoryHref } from "@/lib/utils";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import { LanguageSwitcher } from "@/components/site/language-switcher";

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

export async function Footer() {
  const supabase = await createClient();
  const [{ data: extra }, { data: cats }] = await Promise.all([
    supabase.from("pages").select("slug, title").eq("status", "published").eq("show_in_footer", true).order("sort").order("title").limit(8),
    supabase.from("categories").select("slug, name").order("sort"),
  ]);
  // Pages ticked "show in footer" in Admin, other than the ones already linked below
  const pages = (extra ?? []).filter((p) => !FIXED.has(p.slug));
  const col = "block py-[7px] text-[13px] leading-snug hover:text-white hover:underline lg:mb-1 lg:py-0.5";
  return (
    <footer className="mt-16 bg-brand-deep pt-12 text-[#d0e0d2]">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 md:gap-9 lg:grid-cols-[1.35fr_1.15fr_1fr_1fr_1fr_1.1fr]">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Logo light size="lg" />
            <p className="mt-4 max-w-[290px] text-[13px] text-[#b2c5b4]">
              An independent directory connecting travellers with tour companies, safari operators and travel agencies across Kenya.
            </p>
            <h3 className="mb-2.5 mt-6 text-sm font-bold text-white">Travel ideas in your inbox</h3>
            <div className="max-w-[380px]"><NewsletterForm /></div>
          </div>
          <div>
            <h3 className="mb-3.5 mt-1 text-sm font-bold text-white">Categories</h3>
            {(cats ?? []).map((c) => <Link key={c.slug} className={col} href={categoryHref(c.slug)}>{c.name} in Kenya</Link>)}
          </div>
          <div>
            <h3 className="mb-3.5 mt-1 text-sm font-bold text-white">Explore</h3>
            <Link className={col} href="/companies">All tour companies</Link>
            <Link className={col} href="/packages">Travel packages</Link>
            <Link className={col} href="/hotels">Hotels & lodges</Link>
            <Link className={col} href="/car-hire">Car hire</Link>
            <Link className={col} href="/counties">Counties</Link>
          </div>
          <div>
            <h3 className="mb-3.5 mt-1 text-sm font-bold text-white">For travellers</h3>
            <Link className={col} href="/companies">Find a company</Link>
            <Link className={col} href="/packages">Compare packages</Link>
            <Link className={col} href="/experts">Travel experts</Link>
            <Link className={col} href="/top-100-companies">Top 100 companies</Link>
            <a className={col} href="https://www.tra.go.ke/" target="_blank" rel="noopener">Licence information ↗</a>
          </div>
          <div>
            <h3 className="mb-3.5 mt-1 text-sm font-bold text-white">For businesses</h3>
            <Link className={col} href="/get-listed">Get listed</Link>
            <Link className={col} href="/for-businesses">How listings work</Link>
            <Link className={col} href="/pricing">Pricing & featured plans</Link>
            <Link className={col} href="/top-100-companies">Claim a top rank</Link>
            <Link className={col} href="/list-your-business">Why list with us</Link>
            <Link className={col} href="/advertise">Advertise with us</Link>
            <Link className={col} href="/listing-policy">Listing policy</Link>
            <Link className={col} href="/verification-policy">Verification policy</Link>
            <Link className={col} href="/login">Sign in</Link>
          </div>
          <div>
            <h3 className="mb-3.5 mt-1 text-sm font-bold text-white">Company</h3>
            <Link className={col} href="/about-us">About us</Link>
            <Link className={col} href="/how-it-works">How it works</Link>
            <Link className={col} href="/faq">FAQ</Link>
            <Link className={col} href="/contact-us">Contact us</Link>
            <Link className={col} href="/partner-with-us">Partner with us</Link>
            <Link className={col} href="/partners">Our partners</Link>
            <Link className={col} href="/responsible-tourism">Responsible tourism</Link>
            <Link className={col} href="/blog">Travel guides</Link>
          </div>
        </div>
        <nav className="mt-9 flex flex-wrap gap-x-1 gap-y-1 border-t border-white/15 pt-5 text-[12.5px]" aria-label="Legal">
          {[...LEGAL, ...pages.map((p) => [`/${p.slug}`, p.title] as const)].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-full px-2.5 py-1 text-[#c3d6c6] transition hover:bg-white/10 hover:text-white">{label}</Link>
          ))}
        </nav>
        <div className="mt-4 flex flex-wrap justify-between gap-4 text-[11px] text-[#a8bcab]">
          <span className="flex flex-wrap items-center gap-3">© {new Date().getFullYear()} Tour Companies in Kenya. <LanguageSwitcher variant="full" dark align="start" /></span>
          <span>A listing is not proof of licensing. Check with the Tourism Regulatory Authority before booking.</span>
        </div>
        <p className="mt-2.5 text-[11px] text-[#a8bcab]">
          Photography via Unsplash:{" "}
          <a className="underline" href="https://unsplash.com/photos/safari-vehicle-under-acacia-tree-gqKxQgct_3U">Nk Ni</a>,{" "}
          <a className="underline" href="https://unsplash.com/photos/elephants-stand-in-the-grassy-savanna-landscape-vgKbOHHQrcU">Craig Stevenson</a>,{" "}
          <a className="underline" href="https://unsplash.com/photos/elephants-walking-beneath-mount-kilimanjaro-ebqLhB-25gg">Nk Ni</a>,{" "}
          <a className="underline" href="https://unsplash.com/photos/the-sun-is-setting-over-the-beach-with-palm-trees-Z-yATRnA0es">Flo P</a>.
        </p>
      </div>
      {/* Illustrated Kenya skyline: decorative, full width, sits on the very bottom edge */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/kenya-tourism-footer.svg" alt="" aria-hidden width={1944} height={171} loading="lazy" decoding="async" className="mt-6 block h-auto w-full select-none" />
    </footer>
  );
}
