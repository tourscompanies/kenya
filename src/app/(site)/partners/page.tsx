import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Handshake } from "@/lib/icons";
import { PageHero } from "@/components/site/page-hero";
import { createPublicClient as createClient } from "@/lib/supabase/public";
import type { Partner } from "@/lib/types";
import { canonicalAlt } from "@/lib/utils";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Our Partners",
  description: "The organisations we work with to help travellers find trustworthy tour companies across Kenya.",
  alternates: canonicalAlt("/partners"),
};

export default async function PartnersPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("partners").select("*").order("sort").order("name");
  const partners = (data ?? []) as Partner[];
  const groups = Array.from(new Set(partners.map((p) => p.kind)));
  return (
    <>
      <PageHero crumb={[{ label: "Partners" }]} title="Our partners" text="The organisations we work with to help travellers find trustworthy tour companies across Kenya." />
      <div className="wrap py-10">
        {partners.length === 0 && (
          <div className="rounded-2xl border border-line bg-white p-10 text-center">
            <Handshake className="mx-auto mb-3 size-10 text-brand" />
            <h2 className="text-xl font-extrabold">Partner announcements coming soon</h2>
            <p className="mt-1 text-sm text-muted">We’re working with tourism bodies and businesses across Kenya.</p>
          </div>
        )}
        {groups.map((g) => (
          <section key={g} className="mb-12">
            <h2 className="mb-5 text-2xl font-extrabold">{g}s</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {partners.filter((p) => p.kind === g).map((p) => {
                const body = (
                  <>
                    <div className="relative grid h-28 place-items-center rounded-xl bg-[#f6f7f2]">
                      {p.logo_url ? <Image src={p.logo_url} alt={`${p.name} logo`} fill sizes="300px" className="object-contain p-5" /> : <span className="text-2xl font-extrabold text-brand">{p.name}</span>}
                    </div>
                    <h3 className="mt-4 font-extrabold">{p.name}</h3>
                    {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}
                    {p.website && <p className="mt-3 text-xs font-bold text-brand">{p.website.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗</p>}
                  </>
                );
                return p.website ? (
                  <a key={p.id} href={p.website} target="_blank" rel="noopener" className="rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-soft">{body}</a>
                ) : (
                  <div key={p.id} className="rounded-2xl border border-line bg-white p-5">{body}</div>
                );
              })}
            </div>
          </section>
        ))}
        <div className="rounded-2xl border border-[#fbd1bd] bg-accent-soft p-8 md:flex md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold">Become a partner</h2>
            <p className="mt-1 text-[#665e50]">Tourism associations, hotels, airlines and service providers: let’s work together.</p>
          </div>
          <Link href="/contact-us?topic=partnership#message" className="mt-4 inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white transition hover:bg-brand-deep focus-visible:outline-offset-4 md:mt-0 md:w-auto">Get in touch <ArrowRight className="size-4" /></Link>
        </div>
      </div>
    </>
  );
}
