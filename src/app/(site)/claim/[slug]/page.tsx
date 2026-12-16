import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck } from "@/lib/icons";
import { ClaimForm } from "./claim-form";
import { QuickClaimForm } from "./quick-claim-form";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "Claim your listing", description: "Claim your existing business listing on Tour Companies in Kenya to manage your profile and respond to enquiries.", robots: { index: false } };

export default async function ClaimPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> }) {
  const { slug } = await params;
  const { t } = await searchParams;
  const token = typeof t === "string" && /^[a-f0-9]{24}$/.test(t) ? t : null;
  const supabase = await createClient();
  const { data: c } = await supabase.from("companies").select("id, slug, name, owner_id, is_sample, phone, email, location:locations(name)").eq("slug", slug).eq("status", "approved").maybeSingle();
  if (!c || c.is_sample) notFound();
  const { data: tokenOk } = token ? await supabase.rpc("claim_token_valid", { cid: c.id, token }) : { data: false };
  const v = await getViewer();
  // One-tap links send new owners to sign-up (most don't have an account yet) and bring them straight back here.
  if (!v) redirect(tokenOk ? `/signup?type=company&next=${encodeURIComponent(`/claim/${slug}?t=${token}`)}` : `/login?next=/claim/${slug}`);
  const { data: mine } = await supabase.from("listing_claims").select("status").eq("company_id", c.id).eq("user_id", v.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const box = "mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-soft md:p-8";
  return (
    <div className="wrap py-10">
      <div className={box}>
        <p className="flex items-center gap-2 text-sm font-bold text-brand"><BadgeCheck className="size-4" /> Claim a free listing</p>
        <h1 className="mt-1 text-3xl font-extrabold">{c.name}</h1>
        <p className="text-sm text-muted">{(c.location as unknown as { name: string } | null)?.name ?? "Kenya"} · <Link href={`/companies/${c.slug}`} className="underline">view listing</Link></p>
        {c.owner_id ? (
          <p className="mt-6 rounded-xl bg-cream p-4 text-sm">{c.owner_id === v.id ? <>You already manage this listing. <Link href="/dashboard/company" className="font-bold text-brand">Open your dashboard</Link>.</> : "This listing is already managed by its business. If that’s wrong, contact us."}</p>
        ) : v.company ? (
          <p className="mt-6 rounded-xl bg-cream p-4 text-sm">Your account already manages {v.company.name}. One account can manage one company; sign in with a different account to claim this one.</p>
        ) : tokenOk && token ? (
          <>
            <p className="mb-5 mt-4 text-sm text-[#46564d]">This claim link was sent to the number on this listing, so there’s no review: confirm your details and the listing is yours.</p>
            <QuickClaimForm companyId={c.id} token={token} defaultName={v.fullName ?? ""} defaultPhone={c.phone ?? ""} />
          </>
        ) : mine?.status === "pending" ? (
          <p className="mt-6 rounded-xl bg-brand-mint p-4 text-sm">Your claim is waiting for review. We’ll notify you in your dashboard once our team has checked it.</p>
        ) : (
          <>
            <p className="mb-5 mt-4 text-sm text-[#46564d]">Tell us who you are. Our team checks every claim, usually by calling the number on the listing{c.phone ? "" : " or your business email"}, before handing over the listing.</p>
            <ClaimForm companyId={c.id} slug={c.slug} defaultName={v.fullName} defaultEmail={v.email} />
          </>
        )}
      </div>
    </div>
  );
}
