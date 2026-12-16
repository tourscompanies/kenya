"use client";
import Link from "next/link";
import { useTransition } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Ban, BadgeCheck, Check, ExternalLink, Eye, Loader2, MoreHorizontal, Pencil, Star } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { DataTable, type BulkAction } from "@/components/dashboard/data-table";
import { applyCompanyOp } from "@/app/actions/admin";
import { startPreview } from "@/app/actions/preview";
import { formatDate } from "@/lib/utils";
import { VerifiedTick } from "@/components/site/verified-tick";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";

const PLAN_OPTIONS: [string, string][] = [
  ["gold:1", "Gold · 1 month"], ["gold:12", "Gold · 12 months"],
  ["platinum:1", "Platinum · 1 month"], ["platinum:6", "Platinum · 6 months"], ["platinum:12", "Platinum · 12 months"],
  ["standard:12", "Standard · 12 months"], ["enterprise:1", "Enterprise · 1 month"], ["enterprise:6", "Enterprise · 6 months"], ["enterprise:12", "Enterprise · 12 months"],
];

export type CompanyRow = {
  id: string; slug: string; name: string; email: string | null; phone: string | null; website: string | null;
  licence_number: string | null; licence_verified: boolean; featured: boolean; status: string; is_sample: boolean;
  created_at: string; category: string | null; location: string | null; packages: number; owner: string | null;
  plan: number; verified: boolean; badges: { name: string; color: string }[];
};

type Lists = { badges: [string, string][]; categories: [string, string][]; boards: [string, string][] };

function RowActions({ c, perms }: { c: CompanyRow; perms: string[] }) {
  const [pending, start] = useTransition();
  const run = (op: string) => start(async () => { await applyCompanyOp([c.id], op); });
  const can = (p: string) => perms.includes(p);
  const approve = can("companies.manage") && c.status !== "approved";
  const item = "flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium outline-none data-[highlighted]:bg-brand-mint data-[highlighted]:text-brand";
  return (
    <div className="flex items-center justify-end gap-1.5">
      {pending && <Loader2 className="size-4 animate-spin text-muted" />}
      {approve ? (
        <button disabled={pending} onClick={() => run("approve")} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-50"><Check className="size-3.5" /> Approve</button>
      ) : can("companies.manage") ? (
        <Link prefetch={false} href={`/admin/companies/${c.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-bold hover:border-brand hover:text-brand"><Pencil className="size-3.5" /> Edit</Link>
      ) : null}
      <Dropdown.Root modal={false}>
        <Dropdown.Trigger disabled={pending} aria-label={`More actions for ${c.name}`} className="grid size-8 place-items-center rounded-lg border border-line bg-white text-ink hover:border-brand hover:text-brand data-[state=open]:border-brand data-[state=open]:text-brand"><MoreHorizontal className="size-4" /></Dropdown.Trigger>
        <Dropdown.Portal>
          <Dropdown.Content align="end" sideOffset={6} className="z-50 min-w-48 rounded-xl border border-line bg-white p-1.5 text-ink shadow-[0_12px_32px_-12px_#0b2a1c40]">
            {approve && can("companies.manage") && <Dropdown.Item asChild className={item}><Link prefetch={false} href={`/admin/companies/${c.id}`}><Pencil className="size-4 text-muted" /> Edit</Link></Dropdown.Item>}
            {c.status === "approved" && <Dropdown.Item asChild className={item}><Link prefetch={false} href={`/companies/${c.slug}`} target="_blank"><ExternalLink className="size-4 text-muted" /> View on site</Link></Dropdown.Item>}
            <Dropdown.Item onSelect={() => start(async () => { await startPreview(c.id); })} className={item}><Eye className="size-4 text-muted" /> Preview dashboard</Dropdown.Item>
            {can("listings.feature") && c.status === "approved" && <Dropdown.Item onSelect={() => run(c.featured ? "unfeature" : "feature")} className={item}><Star className="size-4 text-muted" /> {c.featured ? "Unfeature" : "Feature"}</Dropdown.Item>}
            {can("companies.verify") && c.licence_number && <Dropdown.Item onSelect={() => run(c.licence_verified ? "unverify" : "verify")} className={item}><BadgeCheck className="size-4 text-muted" /> {c.licence_verified ? "Unmark licence" : "Mark licence checked"}</Dropdown.Item>}
            {can("companies.manage") && c.status !== "rejected" && <>
              <Dropdown.Separator className="my-1 h-px bg-line" />
              <Dropdown.Item onSelect={() => run("reject")} className={item + " text-accent data-[highlighted]:bg-accent-soft data-[highlighted]:text-accent"}><Ban className="size-4" /> Reject</Dropdown.Item>
            </>}
          </Dropdown.Content>
        </Dropdown.Portal>
      </Dropdown.Root>
    </div>
  );
}

export function CompaniesTable({ rows, perms, lists }: { rows: CompanyRow[]; perms: string[]; lists: Lists }) {
  const columns: ColumnDef<CompanyRow, unknown>[] = [
    {
      id: "company", header: "Company",
      cell: ({ row: { original: c } }) => (
        <div>
          <strong className="inline-flex items-center gap-1">{c.name}{c.verified && <VerifiedTick size={15} />}</strong> {c.is_sample && <Badge variant="sample">Sample</Badge>} {c.featured && <Badge variant="solid"><Star className="size-3" /> Featured</Badge>} {c.plan >= 1 && <Badge variant="warning">{PLAN_LEVEL_NAMES[Math.min(4, c.plan)]}</Badge>}
          <span className="block text-xs text-muted">{c.category ?? "—"} · {c.location ?? "—"}</span>
          {c.badges.length > 0 && (
            <span className="mt-1 flex flex-wrap gap-1">
              {c.badges.map((b) => <span key={b.name} className="rounded-full px-2 py-0.5 text-xs font-bold text-white" style={{ background: b.color }}>{b.name}</span>)}
            </span>
          )}
        </div>
      ),
    },
    {
      id: "contact", header: "Contact",
      cell: ({ row: { original: c } }) => (
        <div className="text-xs">{c.email ?? "—"}<br />{c.phone ?? ""}{c.website && <><br /><a href={c.website} target="_blank" rel="noopener nofollow" className="text-brand underline">website</a></>}</div>
      ),
    },
    { id: "owner", header: "Owner account", cell: ({ row }) => <span className="text-xs">{row.original.owner ?? <span className="text-muted">Unclaimed</span>}</span> },
    {
      id: "licence", header: "Licence",
      cell: ({ row: { original: c } }) => (
        <div className="text-xs">{c.licence_number ?? <span className="text-muted">Not given</span>}{c.licence_verified && <span className="mt-1 flex items-center gap-1 font-bold text-brand"><BadgeCheck className="size-3.5" /> Checked</span>}</div>
      ),
    },
    { id: "packages", header: "Packages", cell: ({ row }) => row.original.packages },
    { id: "joined", header: "Joined", cell: ({ row }) => <span className="whitespace-nowrap text-xs">{formatDate(row.original.created_at.slice(0, 10))}</span> },
    { id: "status", header: "Status", cell: ({ row: { original: c } }) => <Badge variant={c.status === "approved" ? "default" : c.status === "pending" ? "warning" : "sample"}>{c.status === "approved" ? "live" : c.status}</Badge> },
    { id: "actions", header: "", enableHiding: false, cell: ({ row }) => <RowActions c={row.original} perms={perms} /> },
  ];
  const bulk: BulkAction[] = [
    ...(perms.includes("companies.manage") ? [{ op: "approve", label: "Approve" }, { op: "reject", label: "Reject" }, { op: "pending", label: "Back to review", group: "Status" }] : []),
    ...(perms.includes("companies.verify") ? [{ op: "verify", label: "Mark licence checked", group: "Status" }] : []),
    ...(perms.includes("companies.manage") ? [{ op: "category", label: "Change category", options: lists.categories, group: "Status", confirm: "Move {n} companies to {v}?" }] : []),
    ...(perms.includes("listings.feature") ? [
      { op: "feature", label: "Feature", group: "Promote" }, { op: "unfeature", label: "Unfeature", group: "Promote" },
      { op: "plan", label: "Give plan", options: PLAN_OPTIONS, group: "Promote", confirm: "Give {n} companies {v} free of charge? They get every benefit of that plan." },
      { op: "unplan", label: "Remove free plan", group: "Promote", confirm: "Remove complimentary plans from {n} companies? Paid plans are not touched." },
      { op: "top100", label: "Add to Top 100", options: lists.boards, group: "Promote", confirm: "Place {n} companies at the top of the {v}? This is complimentary and is not counted as revenue." },
      { op: "untop", label: "Remove from Top 100", options: lists.boards, group: "Promote", confirm: "Remove complimentary places on the {v} for {n} companies?" },
    ] as BulkAction[] : []),
    ...(perms.includes("badges.manage") && lists.badges.length ? [
      { op: "badge", label: "Award badge", options: lists.badges, group: "Badges", confirm: "Award “{v}” to {n} companies?" },
      { op: "unbadge", label: "Remove badge", options: lists.badges, group: "Badges" },
    ] as BulkAction[] : []),
    ...(perms.includes("companies.verify") ? [
      { op: "tick", label: "Give blue tick (12 months)", group: "Badges", confirm: "Give the Verified blue tick to {n} companies for 12 months?" },
      { op: "untick", label: "Remove blue tick", group: "Badges" },
    ] as BulkAction[] : []),
    ...(perms.includes("companies.manage") ? [{ op: "delete", label: "Delete", tone: "danger" as const, confirm: "Permanently delete {n} companies and all their packages, hotels, vehicles and enquiries? This cannot be undone." }] : []),
  ];
  return <DataTable rows={rows} columns={columns} bulk={bulk} onBulk={applyCompanyOp} empty="No companies match these filters." />;
}
