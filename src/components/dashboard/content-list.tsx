import Link from "next/link";
import Image from "next/image";
import { ExternalLink, FileText, Plus } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageTitle, Panel } from "@/components/dashboard/shell";
import { formatDate } from "@/lib/utils";
import { Bulk, RowCheck, SelectAll, type BulkOp } from "./bulk";

type Row = { id: string; slug: string; title: string; status: string; updated_at: string; cover_url: string | null; category?: string | null; show_in_footer?: boolean; featured?: boolean };

export function ContentList({ kind, rows, filter }: { kind: "page" | "post"; rows: Row[]; filter?: string }) {
  const base = kind === "page" ? "/admin/pages" : "/admin/posts";
  const label = kind === "page" ? "Pages" : "Blog posts";
  const tabs = [["", "All"], ["published", "Published"], ["draft", "Drafts"]] as const;
  return (
    <>
      <PageTitle title={label}>
        <Button asChild><Link prefetch={false} href={`${base}/new`}><Plus /> {kind === "page" ? "New page" : "New post"}</Link></Button>
      </PageTitle>
      <div className="mb-4 flex gap-1.5">
        {tabs.map(([v, l]) => (
          <Link prefetch={false} key={v} href={v ? `${base}?status=${v}` : base} className={(filter ?? "") === v ? "rounded-full bg-brand px-3.5 py-1.5 text-xs font-bold text-white" : "rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-muted ring-1 ring-line"}>{l}</Link>
        ))}
      </div>
      <Bulk table={kind === "page" ? "pages" : "posts"} ops={[
        { op: "set:status:published", label: "Publish" },
        { op: "set:status:draft", label: "Unpublish" },
        ...(kind === "post" ? [{ op: "set:featured:true", label: "Feature" }, { op: "set:featured:false", label: "Unfeature" }] as BulkOp[] : []),
        { op: "delete", label: "Delete", tone: "danger", confirm: `Permanently delete {n} ${kind}s? This cannot be undone.` },
      ]}>
      <Panel>
        {rows.length ? (
          <ul className="divide-y divide-[#eceef1]">
            <li className="flex items-center gap-3 pb-3 text-xs font-bold uppercase tracking-wider text-[#8592a3]"><SelectAll /> Select all</li>
            {rows.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-3">
                <RowCheck id={r.id} label={r.title} />
                <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#eef2ec] text-brand">
                  {r.cover_url ? <Image src={r.cover_url} alt="" fill sizes="56px" className="object-cover" /> : <FileText className="size-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <Link prefetch={false} href={`${base}/${r.id}`} className="block truncate font-bold hover:text-brand">{r.title}</Link>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <Badge variant={r.status === "published" ? "default" : "muted"}>{r.status === "published" ? "Published" : "Draft"}</Badge>
                    {r.category && <span>{r.category} ·</span>}
                    {r.featured && <span>Featured ·</span>}
                    {r.show_in_footer && <span>In footer ·</span>}
                    <span>{kind === "page" ? "/" : "/blog/"}{r.slug} · updated {formatDate(r.updated_at)}</span>
                  </span>
                </span>
                {r.status === "published" && <Link prefetch={false} href={kind === "page" ? `/${r.slug}` : `/blog/${r.slug}`} target="_blank" aria-label="View on site" className="hidden text-muted hover:text-brand sm:block"><ExternalLink className="size-4" /></Link>}
                <Link prefetch={false} href={`${base}/${r.id}`} className="text-sm font-bold text-brand hover:underline">Edit</Link>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Nothing here yet. {kind === "page" ? "Create pages like About us, Terms or Privacy policy." : "Write your first travel guide or company news."}</p>}
      </Panel>
      </Bulk>
    </>
  );
}
