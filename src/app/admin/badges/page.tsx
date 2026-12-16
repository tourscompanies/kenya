import Link from "next/link";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Bulk, RowCheck, SelectAll } from "@/components/dashboard/bulk";
import { BADGE_ICONS, CustomBadge } from "@/components/site/custom-badge";
import { VerifiedTick, PlanBadge } from "@/components/site/verified-tick";
import { saveBadge } from "@/app/actions/badges";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";

type B = { id: string; slug: string; name: string; description: string | null; icon: string; color: string; active: boolean; sort: number };

export default async function AdminBadges({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await requirePerm("badges.manage");
  const { msg } = await searchParams;
  const supabase = await createClient();
  const [{ data }, { data: awarded }] = await Promise.all([
    supabase.from("badges").select("*").order("sort").order("name"),
    supabase.from("company_badges").select("badge_id"),
  ]);
  const counts = new Map<string, number>();
  for (const r of awarded ?? []) counts.set(r.badge_id, (counts.get(r.badge_id) ?? 0) + 1);
  const badges = (data ?? []) as B[];
  const input = "h-9 rounded-lg border border-line bg-white px-2.5 text-sm";
  const Form = ({ b }: { b?: B }) => (
    <form action={saveBadge} className="grid flex-1 items-center gap-2 md:grid-cols-[1fr_1.6fr_130px_56px_70px_auto]">
      {b && <input type="hidden" name="id" value={b.id} />}
      <input name="name" required minLength={2} maxLength={40} defaultValue={b?.name} placeholder="Badge name, e.g. Eco Friendly" className={input} aria-label="Name" />
      <input name="description" maxLength={200} defaultValue={b?.description ?? ""} placeholder="What it means (shown on hover)" className={input} aria-label="Description" />
      <select name="icon" defaultValue={b?.icon ?? "award"} className={input} aria-label="Icon">{Object.keys(BADGE_ICONS).map((i) => <option key={i} value={i}>{i}</option>)}</select>
      <input name="color" type="color" defaultValue={b?.color ?? "#0d9482"} className="h-9 w-14 cursor-pointer rounded-lg border border-line bg-white p-1" aria-label="Colour" />
      <input name="sort" type="number" min={0} defaultValue={b?.sort ?? 100} className={input} aria-label="Order" />
      <span className="flex items-center gap-2">
        {b && <label className="flex items-center gap-1 text-xs font-semibold"><input type="checkbox" name="active" defaultChecked={b.active} className="accent-[#0d9482]" /> Shown</label>}
        <button className="h-9 rounded-lg bg-brand px-3 text-xs font-bold text-white">{b ? "Save" : "Add badge"}</button>
      </span>
    </form>
  );
  return (
    <>
      <PageTitle title="Badges" text="Badges you award to businesses. They show on company cards and profiles, with the description on hover. Award them from the Companies list (select, then “Award badge”) or on a company’s page." />
      {msg && <p role="status" className="mb-4 rounded-lg bg-brand-mint px-3 py-2 text-sm font-semibold text-brand">{msg}</p>}
      <Panel title="Built-in badges" className="mb-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <span className="flex items-center gap-1.5"><VerifiedTick size={18} /> Verified: from <Link prefetch={false} href="/admin/verifications" className="font-bold text-brand hover:underline">Verified badges</Link> or “Give blue tick” on a company</span>
          <span className="flex flex-wrap items-center gap-1.5"><PlanBadge level={1} /> <PlanBadge level={2} /> <PlanBadge level={3} /> <PlanBadge level={4} /> from a paid or free plan (<Link prefetch={false} href="/admin/memberships" className="font-bold text-brand hover:underline">Memberships</Link>)</span>
        </div>
      </Panel>
      <Panel title="Add a badge" className="mb-5"><Form /></Panel>
      <Bulk table="badges" ops={[
        { op: "set:active:true", label: "Show" },
        { op: "set:active:false", label: "Hide" },
        { op: "delete", label: "Delete", tone: "danger", confirm: "Delete {n} badges? They are removed from every business that has them." },
      ]}>
        <Panel>
          {badges.length ? (
            <div className="divide-y divide-[#eceef1]">
              <p className="flex items-center gap-2 pb-2 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all</p>
              {badges.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                  <RowCheck id={b.id} label={b.name} />
                  <span className="w-40 shrink-0"><CustomBadge b={b} size="md" className={b.active ? "" : "opacity-50"} /><span className="mt-1 block text-xs text-muted">{counts.get(b.id) ?? 0} businesses{!b.active && " · hidden"}</span></span>
                  <Form b={b} />
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-muted">No badges yet.</p>}
        </Panel>
      </Bulk>
    </>
  );
}
