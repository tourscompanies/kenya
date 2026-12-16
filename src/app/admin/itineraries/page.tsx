import Link from "next/link";
import Image from "next/image";
import { Download, FileDown, Trophy, UserRound, Users } from "@/lib/icons";
import { EmptyState, Initials, PageTitle, Panel, StatCard } from "@/components/dashboard/shell";
import { RangeFilter } from "@/components/dashboard/range-filter";
import { Pagination } from "@/components/dashboard/pagination";
import { createClient } from "@/lib/supabase/server";
import { requirePerm } from "@/lib/viewer";
import { resolveRange } from "@/lib/date-range";
import { tripTitle } from "@/lib/utils";
import { LAYOUTS } from "@/lib/itinerary-html/data";

export const metadata = { title: "Itinerary downloads" };

type Top = { company_id: string; name: string; slug: string; logo_url: string | null; downloads: number; people: number; packages: number };
type Row = {
  id: string; created_at: string; template: string; package_title: string; package_slug: string; company_name: string; company_slug: string;
  user_id: string | null; user_name: string | null; user_email: string | null; user_phone: string | null; user_role: string | null; user_joined: string | null; user_downloads: number; total: number;
};
type SP = Promise<{ range?: string; from?: string; to?: string; company?: string; page?: string }>;
const PER = 50;
const n = (x: number) => new Intl.NumberFormat("en-KE").format(x);
const when = (d: string) => new Date(d).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" });

/** Which companies' itineraries travellers download most, and who downloaded each one. */
export default async function ItineraryDownloads({ searchParams }: { searchParams: SP }) {
  await requirePerm("companies.view");
  const sp = await searchParams;
  const r = resolveRange(sp.range, sp.from, sp.to);
  const company = sp.company && /^[0-9a-f-]{36}$/i.test(sp.company) ? sp.company : null;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  const [top, log] = await Promise.all([
    supabase.rpc("admin_itinerary_top", { from_ts: r.fromTs, to_ts: r.toTs, lim: 10 }),
    supabase.rpc("admin_itinerary_log", { from_ts: r.fromTs, to_ts: r.toTs, company, lim: PER, off: (page - 1) * PER }),
  ]);
  const leaders = (top.data ?? []) as Top[];
  const rows = (log.data ?? []) as Row[];
  const total = Number(rows[0]?.total ?? 0);
  const people = new Set(rows.map((x) => x.user_id).filter(Boolean)).size;
  const filtered = company ? leaders.find((l) => l.company_id === company)?.name ?? rows[0]?.company_name : null;
  const max = Math.max(1, ...leaders.map((l) => Number(l.downloads)));
  const tName = (id: string) => LAYOUTS.find((t) => t.id === id)?.name ?? id;

  return (
    <>
      <PageTitle title="Itinerary downloads" text="PDF itineraries downloaded by signed-in travellers: which companies are most popular and who downloaded.">
        <RangeFilter range={r.range} from={r.fromDay} to={r.toDay} />
      </PageTitle>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={FileDown} label="Downloads" value={n(total)} hint={filtered ? `For ${filtered}` : "In this period"} />
        <StatCard icon={Trophy} tone="accent" label="Top company" value={leaders[0] ? n(Number(leaders[0].downloads)) : "—"} hint={leaders[0]?.name ?? "No downloads yet"} />
        <StatCard icon={Users} tone="amber" label="Companies downloaded" value={n(leaders.length)} hint="With at least one download" />
        <StatCard icon={UserRound} tone="blue" label="People (this page)" value={n(people)} hint="Different travellers in the list below" />
      </div>

      <div className="mb-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Panel title="Most downloaded companies" icon={Trophy}>
          {leaders.length ? (
            <ol className="space-y-2">
              {leaders.map((l, i) => (
                <li key={l.company_id}>
                  <Link prefetch={false} href={`/admin/itineraries?${new URLSearchParams({ ...(sp.range ? { range: sp.range } : {}), ...(sp.from ? { from: sp.from } : {}), ...(sp.to ? { to: sp.to } : {}), company: l.company_id })}`}
                    className={`flex items-center gap-3 rounded-xl p-2 transition hover:bg-[#f5f8f4] ${company === l.company_id ? "bg-[#e3f4f1]" : ""}`}>
                    <span className="w-5 text-center text-sm font-extrabold text-muted">{i + 1}</span>
                    <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#e3f4f1] text-sm font-extrabold text-[#0b6e61]">
                      {l.logo_url ? <Image src={l.logo_url} alt="" fill sizes="40px" className="object-cover" /> : l.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-sm">{l.name}</strong>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#eef1ec]"><span className="block h-full rounded-full bg-[#0d9482]" style={{ width: `${(Number(l.downloads) / max) * 100}%` }} /></span>
                      <span className="mt-1 block text-xs text-muted">{n(Number(l.people))} people · {n(Number(l.packages))} itineraries</span>
                    </span>
                    <strong className="shrink-0 tabular-nums">{n(Number(l.downloads))}</strong>
                  </Link>
                </li>
              ))}
            </ol>
          ) : <EmptyState icon={Download} text="No itinerary downloads in this period yet." />}
        </Panel>

        <Panel title={filtered ? `Downloads · ${filtered}` : "Latest downloads"} icon={Download} action={company ? <Link prefetch={false} href={`/admin/itineraries${sp.range ? `?range=${sp.range}` : ""}`} className="text-sm font-bold text-brand hover:underline">Show all companies</Link> : undefined}>
          {rows.length ? (
            <div className="-mx-2 overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-2 py-2 font-bold">Who downloaded</th><th className="px-2 py-2 font-bold">Contact</th><th className="px-2 py-2 font-bold">Itinerary</th><th className="px-2 py-2 font-bold">When</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((x) => (
                    <tr key={x.id} className="border-t border-[#eef1ec] align-top">
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-2.5">
                          <Initials name={x.user_name || x.user_email || "?"} />
                          <div className="min-w-0">
                            {x.user_id ? <Link prefetch={false} href={`/admin/users?q=${encodeURIComponent(x.user_email ?? "")}`} className="block truncate font-bold hover:text-brand">{x.user_name || "No name"}</Link> : <span className="font-bold text-muted">Deleted account</span>}
                            <span className="block text-xs text-muted">{x.user_role === "company" ? "Business account" : x.user_role === "admin" ? "Staff" : "Traveller"}{x.user_joined ? ` · joined ${new Date(x.user_joined).toLocaleDateString("en-KE", { month: "short", year: "numeric" })}` : ""} · {n(Number(x.user_downloads))} downloads</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-xs">
                        {x.user_email && <a href={`mailto:${x.user_email}`} className="block truncate text-brand hover:underline">{x.user_email}</a>}
                        {x.user_phone && <a href={`tel:${x.user_phone}`} className="block text-muted hover:text-brand">{x.user_phone}</a>}
                      </td>
                      <td className="px-2 py-3">
                        <Link prefetch={false} href={`/packages/${x.package_slug}`} target="_blank" className="block font-semibold hover:text-brand">{tripTitle(x.package_title, x.company_name)}</Link>
                        <span className="block text-xs text-muted">{x.company_name} · {tName(x.template)}</span>
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-xs text-muted">{when(x.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState icon={Download} text="Nobody has downloaded an itinerary in this period." />}
          {total > PER && <Pagination total={total} page={page} perPage={PER} basePath="/admin/itineraries" params={{ range: sp.range, from: sp.from, to: sp.to, company: sp.company }} />}
        </Panel>
      </div>
    </>
  );
}
