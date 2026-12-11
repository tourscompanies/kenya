"use client";
import Link from "next/link";
import { useTransition } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { BadgeCheck, ExternalLink, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable, type BulkAction } from "@/components/dashboard/data-table";
import { applyCompanyOp } from "@/app/actions/admin";
import { formatDate } from "@/lib/utils";
import { VerifiedTick } from "@/components/site/verified-tick";
import { PLAN_LEVEL_NAMES } from "@/lib/plans";

const PLAN_OPTIONS: [string, string][] = [
  ["gold:1", "Gold · 1 month"], ["gold:12", "Gold · 12 months"],
  ["platinum:1", "Platinum · 1 month"], ["platinum:6", "Platinum · 6 months"], ["platinum:12", "Platinum · 12 months"],
  ["standard:12", "Standard · 12 months"], ["lifetime:0", "Lifetime"],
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
  const btn = "rounded-md border border-line px-2.5 py-1 text-xs font-bold hover:border-brand disabled:opacity-50";
  const can = (p: string) => perms.includes(p);
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {can("companies.manage") && c.status !== "approved" && <button disabled={pending} onClick={() => run("approve")} className="rounded-md bg-brand px-2.5 py-1 text-xs font-bold text-white disabled:opacity-50">Approve</button>}
      {can("companies.manage") && c.status !== "rejected" && <button disabled={pending} onClick={() => run("reject")} className={btn}>Reject</button>}
      {can("companies.verify") && c.licence_number && <button disabled={pending} onClick={() => run(c.licence_verified ? "unverify" : "verify")} className={btn}>{c.licence_verified ? "Unmark licence" : "Licence checked"}</button>}
      {can("listings.feature") && c.status === "approved" && <button disabled={pending} onClick={() => run(c.featured ? "unfeature" : "feature")} className={btn}>{c.featured ? "Unfeature" : "Feature"}</button>}
      {can("companies.manage") && <Link href={`/admin/companies/${c.id}`} className={btn}>Edit</Link>}
      {c.status === "approved" && <Link href={`/companies/${c.slug}`} target="_blank" className={btn + " inline-flex items-center gap-1"}>View <ExternalLink className="size-3" /></Link>}
    </div>
  );
}

export function CompaniesTable({ rows, perms, lists }: { rows: CompanyRow[]; perms: string[]; lists: Lists }) {
  const columns: ColumnDef<CompanyRow, unknown>[] = [
    {
      id: "company", header: "Company",
      cell: ({ row: { original: c } }) => (
        <div>
          <strong className="inline-flex items-center gap-1">{c.name}{c.verified && <VerifiedTick size={15} />}</strong> {c.is_sample && <Badge variant="sample">Sample</Badge>} {c.featured && <Badge variant="solid"><Star className="size-3" /> Featured</Badge>} {c.plan >= 1 && <Badge variant="warning">{PLAN_LEVEL_NAMES[Math.min(3, c.plan)]}</Badge>}
          <span className="block text-xs text-muted">{c.category ?? "—"} · {c.location ?? "—"}</span>
          {c.badges.length > 0 && (
            <span className="mt-1 flex flex-wrap gap-1">
              {c.badges.map((b) => <span key={b.name} className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ background: b.color }}>{b.name}</span>)}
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
    ...(perms.includes("companies.manage") ? [{ op: "approve", label: "Approve" }, { op: "reject", label: "Reject" }, { op: "pending", label: "Back to review" }] : []),
    ...(perms.includes("companies.verify") ? [{ op: "verify", label: "Mark licence checked" }] : []),
    ...(perms.includes("companies.manage") ? [{ op: "category", label: "Change category", options: lists.categories, confirm: "Move {n} companies to {v}?" }] : []),
    ...(perms.includes("listings.feature") ? [
      { op: "feature", label: "Feature" }, { op: "unfeature", label: "Unfeature" },
      { op: "plan", label: "Give plan", options: PLAN_OPTIONS, confirm: "Give {n} companies {v} free of charge? They get every benefit of that plan." },
      { op: "unplan", label: "Remove free plan", confirm: "Remove complimentary plans from {n} companies? Paid plans are not touched." },
      { op: "top100", label: "Add to Top 100", options: lists.boards, confirm: "Place {n} companies at the top of the {v}? This is complimentary and is not counted as revenue." },
      { op: "untop", label: "Remove from Top 100", options: lists.boards, confirm: "Remove complimentary places on the {v} for {n} companies?" },
    ] as BulkAction[] : []),
    ...(perms.includes("badges.manage") && lists.badges.length ? [
      { op: "badge", label: "Award badge", options: lists.badges, confirm: "Award “{v}” to {n} companies?" },
      { op: "unbadge", label: "Remove badge", options: lists.badges },
    ] as BulkAction[] : []),
    ...(perms.includes("companies.verify") ? [
      { op: "tick", label: "Give blue tick (12 months)", confirm: "Give the Verified blue tick to {n} companies for 12 months?" },
      { op: "untick", label: "Remove blue tick" },
    ] as BulkAction[] : []),
    ...(perms.includes("companies.manage") ? [{ op: "delete", label: "Delete", tone: "danger" as const, confirm: "Permanently delete {n} companies and all their packages, hotels, vehicles and enquiries? This cannot be undone." }] : []),
  ];
  return <DataTable rows={rows} columns={columns} bulk={bulk} onBulk={applyCompanyOp} empty="No companies match these filters." />;
}
