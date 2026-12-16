import Link from "next/link";
import { render } from "react-email";
import { CheckCircle2, CircleAlert, Mail, Send } from "@/lib/icons";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { requirePerm } from "@/lib/viewer";
import { emailCatalog } from "@/emails/catalog";
import { DEFAULT_FROM, emailConfigured } from "@/lib/email";
import { siteUrl, cn } from "@/lib/utils";
import { sendTestEmail } from "./actions";

export const dynamic = "force-dynamic";

export default async function EmailsPage({ searchParams }: { searchParams: Promise<{ t?: string; sent?: string; err?: string }> }) {
  const v = await requirePerm("settings.manage");
  const sp = await searchParams;
  const items = emailCatalog();
  const current = items.find((i) => i.id === sp.t) ?? items[0];
  const html = await render(current.render());
  const groups = [...new Set(items.map((i) => i.group))];
  const keyOk = emailConfigured();
  const hookOk = !!process.env.SEND_EMAIL_HOOK_SECRET;
  const from = process.env.EMAIL_FROM || DEFAULT_FROM;

  return (
    <>
      <PageTitle title="Emails" text="Every email the site sends, in your brand. Preview each one and send yourself a test." />

      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <Status ok={keyOk} title="Resend connected" text={keyOk ? "RESEND_API_KEY is set." : "Add RESEND_API_KEY in HCode environment variables, then redeploy."} />
        <Status ok title="Sender" text={from} />
        <Status ok={hookOk} title="Account emails" text={hookOk ? "Supabase sends sign-up and password emails through these templates." : `Supabase Send Email hook not set up yet. URL: ${siteUrl()}/api/auth/send-email`} />
      </div>

      {sp.sent && <p role="status" className="mb-4 rounded-xl bg-brand-mint px-4 py-3 text-sm font-semibold text-brand">Test sent to {v.email}. Check your inbox (and spam folder the first time).</p>}
      {sp.err && <p role="alert" className="mb-4 rounded-xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">{sp.err}</p>}

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Panel title="Templates" icon={Mail}>
          <nav className="-mx-2 space-y-4">
            {groups.map((g) => (
              <div key={g}>
                <p className="px-2 pb-1 text-xs font-bold uppercase tracking-wider text-muted">{g}</p>
                {items.filter((i) => i.group === g).map((i) => (
                  <Link prefetch={false} key={i.id} href={`/admin/emails?t=${i.id}`} className={cn("block rounded-xl px-2.5 py-2 text-sm transition", i.id === current.id ? "bg-brand-mint font-bold text-brand" : "hover:bg-[#f5f8f4]")}>
                    {i.label}
                    <span className="block text-xs font-normal text-muted">{i.when}</span>
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </Panel>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-[#e7ece5]">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Subject</p>
              <p className="truncate font-bold">{current.subject}</p>
            </div>
            <form action={sendTestEmail}>
              <input type="hidden" name="t" value={current.id} />
              <button disabled={!keyOk} className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50" title={keyOk ? `Send to ${v.email}` : "Connect Resend first"}>
                <Send className="size-4" /> Send test to me
              </button>
            </form>
          </div>
          <iframe title={`${current.label} preview`} srcDoc={html} className="h-[1100px] w-full rounded-2xl bg-[#f3f6f4] ring-1 ring-[#e7ece5]" />
        </div>
      </div>
    </>
  );
}

function Status({ ok, title, text }: { ok: boolean; title: string; text: string }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-[#e7ece5]">
      {ok ? <CheckCircle2 className="size-5 shrink-0 text-brand" /> : <CircleAlert className="size-5 shrink-0 text-accent" />}
      <div className="min-w-0">
        <p className="text-sm font-bold">{title}</p>
        <p className="break-words text-xs text-muted">{text}</p>
      </div>
    </div>
  );
}
