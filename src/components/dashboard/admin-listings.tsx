import Link from "next/link";
import { Bulk, RowCheck, SelectAll } from "./bulk";
import Image from "next/image";
import { ExternalLink, ImageOff, Plus } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { Pagination } from "@/components/dashboard/pagination";
import { setListingStatus } from "@/app/actions/admin";

export type AdminListingRow = { id: string; slug: string; name: string; status: string; cover_url: string | null; sub: string; company: string | null; companyId: string | null; companyLive: boolean; featured?: boolean };

/** Shared Admin table for hotels, vehicles and packages: search, status tabs, publish toggle, edit. */
export function AdminListings({ kind, title, text, rows, total, page, perPage, params, publicBase }: {
  kind: "hotels" | "vehicles" | "packages"; title: string; text: string; rows: AdminListingRow[]; total: number; page: number; perPage: number;
  params: { q?: string; status?: string; company?: string; photo?: string }; publicBase: string;
}) {
  const base = `/admin/${kind}`;
  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...patch })) if (v) p.set(k, v);
    return `${base}${p.size ? `?${p}` : ""}`;
  };
  const sel = "h-9 rounded-lg border border-line bg-white px-2.5 text-sm";
  return (
    <>
      <PageTitle title={title} text={text}>
        <Button asChild><Link prefetch={false} href={`${base}/new`}><Plus /> Add</Link></Button>
      </PageTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        {[["", "All"], ["published", "Published"], ["draft", "Drafts"]].map(([v, l]) => (
          <Link prefetch={false} key={v} href={qs({ status: v || undefined, page: undefined })} className={(params.status ?? "") === v ? "rounded-lg bg-brand px-3.5 py-1.5 text-sm font-bold text-white" : "rounded-lg bg-white px-3.5 py-1.5 text-sm font-bold text-muted hover:text-ink"}>{l}</Link>
        ))}
      </div>
      <form className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-white p-3 shadow-[0_2px_6px_#22303e0d]">
        {params.status && <input type="hidden" name="status" value={params.status} />}
        {params.company && <input type="hidden" name="company" value={params.company} />}
        <input name="q" defaultValue={params.q} placeholder="Search by name" className={sel + " w-60"} aria-label="Search" />
        <select name="photo" defaultValue={params.photo ?? ""} className={sel} aria-label="Photos">
          <option value="">Any photo</option>
          <option value="none">No photo yet</option>
          <option value="has">Has a photo</option>
        </select>
        <button className="h-9 rounded-lg bg-brand px-4 text-sm font-bold text-white">Filter</button>
        {(params.q || params.photo || params.company) && <Link prefetch={false} href={base} className="text-sm font-semibold text-muted underline">Clear</Link>}
      </form>
      <Bulk table={kind} ops={[
        { op: "set:status:published", label: "Publish" },
        { op: "set:status:draft", label: "Unpublish" },
        { op: "set:featured:true", label: "Feature" },
        { op: "set:featured:false", label: "Unfeature" },
        { op: "delete", label: "Delete", tone: "danger", confirm: `Permanently delete {n} ${title.toLowerCase()}? This cannot be undone.` },
      ]}>
      <Panel>
        {rows.length ? (
          <ul className="divide-y divide-[#eceef1]">
            <li className="flex items-center gap-3 pb-3 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all on this page</li>
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3 sm:flex-nowrap">
                <RowCheck id={r.id} label={r.name} />
                <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#eef2ec] text-muted">
                  {r.cover_url ? <Image src={r.cover_url} alt="" fill sizes="56px" className="object-cover" /> : <ImageOff className="size-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <Link prefetch={false} href={`${base}/${r.id}`} className="block truncate font-bold hover:text-brand">{r.name}</Link>
                  <span className="block truncate text-xs text-muted">
                    {r.sub}{r.company && <> · <Link prefetch={false} href={`/admin/companies/${r.companyId}`} className="hover:underline">{r.company}</Link></>}{!r.companyLive && " (company not live)"}
                  </span>
                </span>
                {r.featured && <Badge variant="solid" className="bg-[#f4b400] text-[#3d2600]">★ Featured</Badge>}
                <Badge variant={r.status === "published" ? "default" : "muted"}>{r.status === "published" ? "Published" : "Draft"}</Badge>
                <form action={setListingStatus} className="flex gap-1.5">
                  <input type="hidden" name="table" value={kind} />
                  <input type="hidden" name="id" value={r.id} />
                  <button name="status" value={r.status === "published" ? "draft" : "published"} className="rounded-md border border-line px-2.5 py-1 text-xs font-bold hover:bg-[#f2f4f2]">{r.status === "published" ? "Unpublish" : "Publish"}</button>
                  <Link prefetch={false} href={`${base}/${r.id}`} className="rounded-md bg-brand px-2.5 py-1 text-xs font-bold text-white">Edit</Link>
                  {r.status === "published" && r.companyLive && <Link prefetch={false} href={`${publicBase}/${r.slug}`} target="_blank" aria-label="View on site" className="grid place-items-center rounded-md border border-line px-2 text-muted hover:text-brand"><ExternalLink className="size-3.5" /></Link>}
                </form>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Nothing matches.</p>}
      </Panel>
      </Bulk>
      <Pagination total={total} page={page} perPage={perPage} basePath={base} params={params} />
    </>
  );
}
