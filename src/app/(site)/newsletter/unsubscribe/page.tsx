import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, MailX } from "@/lib/icons";
import { createAnonClient } from "@/lib/supabase/public";
import { checkUnsubscribeToken } from "@/lib/email";

export const metadata: Metadata = { title: "Unsubscribe", description: "Manage your subscription to the Tour Companies in Kenya travel newsletter.", robots: { index: false } };

async function unsubscribe(fd: FormData) {
  "use server";
  const e = String(fd.get("e") ?? "");
  const t = String(fd.get("t") ?? "");
  if (!checkUnsubscribeToken(e, t)) redirect("/newsletter/unsubscribe?invalid=1");
  await createAnonClient().rpc("newsletter_unsubscribe", { p_email: e });
  redirect("/newsletter/unsubscribe?done=1");
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ e?: string; t?: string; done?: string; invalid?: string }> }) {
  const sp = await searchParams;
  const valid = !!sp.e && !!sp.t && checkUnsubscribeToken(sp.e, sp.t);
  return (
    <section className="py-16 md:py-24">
      <div className="wrap max-w-[520px]">
        <div className="rounded-[24px] bg-white p-8 text-center ring-1 ring-line shadow-[0_18px_40px_-28px_#0b2a1c66]">
          {sp.done ? (
            <>
              <CheckCircle2 className="mx-auto size-12 text-brand" />
              <h1 className="mt-4 text-2xl font-extrabold">You’re unsubscribed</h1>
              <p className="mt-2 text-muted">You won’t receive our newsletter any more. Emails about your own enquiries and account still arrive as usual.</p>
            </>
          ) : valid ? (
            <>
              <MailX className="mx-auto size-12 text-accent" />
              <h1 className="mt-4 text-2xl font-extrabold">Unsubscribe from our newsletter?</h1>
              <p className="mt-2 break-all text-muted">{sp.e}</p>
              <form action={unsubscribe} className="mt-6">
                <input type="hidden" name="e" value={sp.e} />
                <input type="hidden" name="t" value={sp.t} />
                <button className="h-12 w-full rounded-xl bg-accent px-6 font-bold text-white hover:bg-accent-dark">Yes, unsubscribe me</button>
              </form>
            </>
          ) : (
            <>
              <MailX className="mx-auto size-12 text-muted" />
              <h1 className="mt-4 text-2xl font-extrabold">This link doesn’t work</h1>
              <p className="mt-2 text-muted">Use the unsubscribe link from your most recent email from us.</p>
            </>
          )}
          <Link href="/" className="mt-6 inline-block text-sm font-bold text-brand hover:underline">Back to the homepage</Link>
        </div>
      </div>
    </section>
  );
}
