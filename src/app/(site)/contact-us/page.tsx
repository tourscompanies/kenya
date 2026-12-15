import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import Link from "next/link";
import { BookOpen, Building2, Clock, Mail, MessageCircle } from "@/lib/icons";
import { createPublicClient } from "@/lib/supabase/public";
import { PageHero } from "@/components/site/page-hero";
import { RichText } from "@/components/editor/rich-text";
import { Suspense, cache } from "react";
import { ContactForm } from "@/components/site/contact-form";
import { JsonLd, webPageLd } from "@/lib/schema";
import { CONTACT_EMAIL, CONTACT_PHONE, siteUrl, waLink, canonicalAlt } from "@/lib/utils";

export const revalidate = 120;

const load = cache(async () => {
  const { data } = await createPublicClient().from("pages").select("title, excerpt, content, meta_title, meta_description, cover_url").eq("slug", "contact-us").eq("status", "published").maybeSingle();
  return data as { title: string; excerpt: string | null; content: string; meta_title: string | null; meta_description: string | null; cover_url: string | null } | null;
});

export async function generateMetadata(): Promise<Metadata> {
  const p = await load();
  return {
    title: p?.meta_title ?? "Contact Us",
    description: p?.meta_description ?? "Questions about our directory, listings, advertising or partnerships? Send us a message.",
    alternates: canonicalAlt(`${siteUrl()}/contact-us`),
  };
}

type ContactProps = { searchParams: Promise<{ topic?: string }> };

// Resolve the topic and runtime site key together, independently of the public content.
async function MessageForm({ searchParams }: ContactProps) {
  const { topic } = await searchParams;
  return <ContactForm topic={topic} captchaSiteKey={process.env.RECAPTCHA_SITE_KEY?.trim()} />;
}

/** Contact page: the text is edited in Admin › Pages ("contact-us"); the form below saves to Admin › Messages. */
export default async function ContactPage({ searchParams }: ContactProps) {
  const p = await load();
  const email = CONTACT_EMAIL;
  const wa = waLink(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || CONTACT_PHONE, "Hello Tour Companies in Kenya");
  const card = "flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-line";
  const icon = "grid size-10 shrink-0 place-items-center rounded-xl";
  return (
    <>
      <JsonLd data={webPageLd("ContactPage", "/contact-us", p?.title ?? "Contact Us", p?.meta_description ?? p?.excerpt)} />
      <PageHero crumb={[{ label: "Contact Us" }]} title={p?.title ?? "Contact Us"} text={p?.excerpt ?? undefined} image={p?.cover_url} />
      <section className="wrap grid gap-6 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8">
        <div className="space-y-4">
          {p && (
            <div className="rounded-[24px] bg-white p-6 ring-1 ring-[#e6ebe3] md:p-8">
              <RichText html={p.content} className="text-[16px]" />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <a href={`tel:${CONTACT_PHONE}`} className={card + " hover:ring-brand"}><span className={icon + " bg-brand-mint text-brand"}><MessageCircle className="size-5" /></span><span><strong className="block text-sm">Phone</strong><span className="text-sm text-muted">{CONTACT_PHONE}</span></span></a>
            {email && <a href={`mailto:${email}`} className={card + " hover:ring-brand"}><span className={icon + " bg-brand-mint text-brand"}><Mail className="size-5" /></span><span className="min-w-0"><strong className="block text-sm">Email</strong><span className="break-all text-sm text-muted">{email}</span></span></a>}
            {wa && <a href={wa} target="_blank" rel="noopener" className={card + " hover:ring-[#25d366]"}><span className={icon + " bg-[#e7f9ee] text-[#128c4b]"}><WhatsAppIcon className="size-5" /></span><span><strong className="block text-sm">WhatsApp</strong><span className="text-sm text-muted">Chat with our team</span></span></a>}
            <Link href="/faq" className={card + " hover:ring-brand"}><span className={icon + " bg-[#e7f0fb] text-[#2f6fd6]"}><BookOpen className="size-5" /></span><span><strong className="block text-sm">FAQ</strong><span className="text-sm text-muted">Quick answers to common questions</span></span></Link>
            <Link href="/get-listed" className={card + " hover:ring-accent"}><span className={icon + " bg-accent-soft text-accent"}><Building2 className="size-5" /></span><span><strong className="block text-sm">Get listed</strong><span className="text-sm text-muted">Add your tourism business free</span></span></Link>
          </div>
        </div>
        <div id="message" className="scroll-mt-28 self-start rounded-[24px] bg-white p-6 shadow-[0_24px_60px_-34px_#0b2a1c59] ring-1 ring-[#e6ebe3] md:p-8">
          <h2 className="text-2xl font-extrabold tracking-[-0.01em]">Send us a message</h2>
          <p className="mb-6 mt-1 flex items-center gap-1.5 text-sm text-muted"><Clock className="size-4" /> We read every message and reply by email.</p>
          <Suspense fallback={<div className="min-h-96" role="status">Loading message form…</div>}>
            <MessageForm searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </>
  );
}
