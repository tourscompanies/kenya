"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type RowSelectionState, type VisibilityState } from "@tanstack/react-table";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Columns3, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export type BulkAction = { op: string; label: string; tone?: "default" | "danger"; confirm?: string; options?: [string, string][] };

/** Server-paginated table: the page passes one page of rows; selection, column visibility and bulk actions run here. */
export function DataTable<T extends { id: string }>({
  rows, columns, bulk = [], onBulk, empty = "No records match these filters.",
}: {
  rows: T[];
  columns: ColumnDef<T, unknown>[];
  bulk?: BulkAction[];
  onBulk?: (ids: string[], op: string) => Promise<{ ok: boolean; message?: string }>;
  empty?: string;
}) {
  const router = useRouter();
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [visibility, setVisibility] = useState<VisibilityState>({});
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const cols = useMemo<ColumnDef<T, unknown>[]>(
    () => [
      {
        id: "select",
        enableHiding: false,
        header: ({ table }) => (
          <input type="checkbox" aria-label="Select all on this page" className="size-4 accent-[#118743]" checked={table.getIsAllRowsSelected()} ref={(el) => { if (el) el.indeterminate = table.getIsSomeRowsSelected(); }} onChange={table.getToggleAllRowsSelectedHandler()} />
        ),
        cell: ({ row }) => <input type="checkbox" aria-label="Select row" className="size-4 accent-[#118743]" checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()} />,
      },
      ...columns,
    ],
    [columns],
  );
  const table = useReactTable({ data: rows, columns: cols, getRowId: (r) => r.id, state: { rowSelection: selection, columnVisibility: visibility }, onRowSelectionChange: setSelection, onColumnVisibilityChange: setVisibility, getCoreRowModel: getCoreRowModel(), enableRowSelection: true });
  const ids = Object.keys(selection).filter((k) => selection[k]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {ids.length > 0 && onBulk ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-brand-mint px-3 py-1.5 text-sm">
            <strong>{ids.length} selected</strong>
            {bulk.map((b) => b.options ? (
              <select
                key={b.op}
                disabled={pending}
                value=""
                aria-label={b.label}
                onChange={(e) => {
                  const v = e.target.value;
                  if (!v) return;
                  const opt = b.options!.find(([x]) => x === v)?.[1] ?? v;
                  if (b.confirm && !window.confirm(b.confirm.replace("{n}", String(ids.length)).replace("{v}", opt))) return;
                  start(async () => {
                    const r = await onBulk(ids, `${b.op}:${v}`);
                    setMsg(r.message ?? null);
                    setSelection({});
                    router.refresh();
                  });
                }}
                className="h-7 max-w-44 rounded-md bg-white px-2 text-xs font-bold text-brand"
              >
                <option value="">{b.label}…</option>
                {b.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            ) : (
              <button
                key={b.op}
                disabled={pending}
                onClick={() => {
                  if (b.confirm && !window.confirm(b.confirm.replace("{n}", String(ids.length)))) return;
                  start(async () => {
                    const r = await onBulk(ids, b.op);
                    setMsg(r.message ?? null);
                    setSelection({});
                    router.refresh();
                  });
                }}
                className={cn("rounded-md px-2.5 py-1 text-xs font-bold", b.tone === "danger" ? "bg-white text-accent" : "bg-white text-brand hover:bg-brand hover:text-white")}
              >
                {b.label}
              </button>
            ))}
            {pending && <Loader2 className="size-4 animate-spin" />}
          </div>
        ) : (
          msg && <p className="text-sm text-brand" role="status">{msg}</p>
        )}
        <div className="ml-auto flex gap-2">
          <button onClick={() => router.refresh()} className="grid size-9 place-items-center rounded-lg border border-line bg-white" aria-label="Refresh"><RefreshCw className="size-4" /></button>
          <Dropdown.Root>
            <Dropdown.Trigger className="flex h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-semibold"><Columns3 className="size-4" /> Columns</Dropdown.Trigger>
            <Dropdown.Portal>
              <Dropdown.Content align="end" className="z-50 min-w-44 rounded-lg border border-line bg-white p-1.5 shadow-lg">
                {table.getAllLeafColumns().filter((c) => c.getCanHide()).map((c) => (
                  <Dropdown.CheckboxItem key={c.id} checked={c.getIsVisible()} onCheckedChange={(v) => c.toggleVisibility(!!v)} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm outline-none hover:bg-[#f2f4f2]">
                    <span className="w-4">{c.getIsVisible() ? "✓" : ""}</span>{String(c.columnDef.header ?? c.id)}
                  </Dropdown.CheckboxItem>
                ))}
              </Dropdown.Content>
            </Dropdown.Portal>
          </Dropdown.Root>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl bg-white shadow-[0_2px_6px_#22303e0d]">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-[#eceef1] bg-[#fafbfc]">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => <th key={h.id} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-[#8592a3]">{flexRender(h.column.columnDef.header, h.getContext())}</th>)}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((r) => (
                <tr key={r.id} className={cn("border-b border-[#eceef1] align-top last:border-0", r.getIsSelected() && "bg-brand-mint/40")}>
                  {r.getVisibleCells().map((c) => <td key={c.id} className="px-4 py-3">{flexRender(c.column.columnDef.cell, c.getContext())}</td>)}
                </tr>
              ))
            ) : (
              <tr><td colSpan={cols.length} className="px-4 py-12 text-center text-sm text-muted">{empty}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
