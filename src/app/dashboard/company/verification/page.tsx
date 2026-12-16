import { CheckCircle2, Clock, XCircle } from "@/lib/icons";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { VerifiedTick } from "@/components/site/verified-tick";
import { getSessionProfile } from "@/lib/supabase/server";
import { VERIFICATION_DOCS, VERIFICATION_PRICE } from "@/lib/plans";
import { formatDate, formatKes } from "@/lib/utils";
import { VerificationForm } from "./form";
import { companyKey } from "@/lib/preview";

export default async function VerificationPage() {
  const { supabase, user, profile } = await getSessionProfile();
  const { data: c } = await supabase.from("companies").select("id, name, verified_until").eq(...(await companyKey(user!.id))).maybeSingle();
  const { data: reqs } = c ? await supabase.from("verifications").select("id, status, amount, created_at, review_note, valid_until").eq("company_id", c.id).order("created_at", { ascending: false }).limit(5) : { data: [] };
  const { data: founding } = c ? await supabase.from("memberships").select("id").eq("company_id", c.id).eq("founding", true).eq("status", "active").limit(1).maybeSingle() : { data: null };
  const price = founding ? 0 : VERIFICATION_PRICE;
  const live = !!c?.verified_until && new Date(c.verified_until) > new Date();
  const pending = reqs?.find((r) => r.status === "pending");
  const soon = live && new Date(c!.verified_until!).getTime() - Date.now() < 30 * 86400000;
  return (
    <>
      <PageTitle title="Verified badge" text="Show travellers your business is real. Verified companies get the blue tick next to their name everywhere on the site." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Panel>
            <div className="flex flex-wrap items-center gap-4">
              <span className="grid size-16 place-items-center rounded-2xl bg-[#e8f3fd]"><VerifiedTick size={38} /></span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold">{live ? "You are verified" : pending ? "We are checking your request" : "Get the blue Verified tick"}</h2>
                <p className="text-sm text-muted">
                  {live ? `Your tick is live until ${formatDate(c!.verified_until!.slice(0, 10))}.${soon ? " Renew now so it doesn’t lapse." : ""}`
                    : pending ? "Our team will check your payment and documents."
                    : `${price ? formatKes(price) + " per year" : "Included in your Founding Membership"}. Hover the tick to see what travellers see.`}
                </p>
              </div>
            </div>
          </Panel>
          {(!live || soon) && !pending && c && (
            <Panel title={live ? "Renew your badge" : "Apply"}>
              <VerificationForm userId={user!.id} defaultName={profile?.full_name ?? ""} price={price} />
            </Panel>
          )}
          {!c && <Panel><p className="text-sm text-muted">Create or claim your company profile first.</p></Panel>}
          {!!reqs?.length && (
            <Panel title="Your requests">
              <ul className="divide-y divide-line text-sm">
                {reqs.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                    {r.status === "approved" ? <CheckCircle2 className="size-5 text-brand" /> : r.status === "pending" ? <Clock className="size-5 text-[#b7791f]" /> : <XCircle className="size-5 text-accent" />}
                    <span className="font-semibold capitalize">{r.status}</span>
                    <span className="text-muted">{formatDate(r.created_at.slice(0, 10))} · {formatKes(r.amount)}</span>
                    {r.review_note && <span className="w-full text-xs text-muted">Note: {r.review_note}</span>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
        <div className="space-y-6">
          <Panel title="What we check">
            <ul className="space-y-2 text-sm text-[#46564d]">{VERIFICATION_DOCS.map((d) => <li key={d} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" /> {d}</li>)}</ul>
          </Panel>
          <Panel title="Why it pays">
            <ul className="list-disc space-y-1.5 pl-4 text-sm text-[#46564d]">
              <li>Blue tick on your profile, listing cards, Top 100 boards and featured spots</li>
              <li>Travellers trust verified operators first when choosing who to enquire with</li>
              <li>Valid for 12 months; we remind you before it expires</li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
