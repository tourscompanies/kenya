"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type RowSelectionState, type VisibilityState } from "@tanstack/react-table";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronRight, Columns3, Loader2, RefreshCw, Trash2, X } from "@/lib/icons";
import { cn } from "@/lib/utils";

/** `group` puts the action inside a named menu; actions without a group show as quick buttons. */
export type BulkAction = { op: string; label: string; tone?: "default" | "danger"; confirm?: string; options?: [string, string][]; group?: string };

const menuCls = "z-50 min-w-52 rounded-xl border border-line bg-white p-1.5 text-sm text-ink shadow-[0_12px_32px_-12px_#0b2a1c40]";
const itemCls = "flex cursor-pointer select-none items-center justify-between gap-3 rounded-lg px-2.5 py-2 font-medium outline-none data-[highlighted]:bg-brand-mint data-[highlighted]:text-brand data-[disabled]:opacity-50";

/** Selection toolbar: a few quick buttons, the rest tucked into grouped menus, delete set apart. */
function BulkBar({ count, bulk, pending, onClear, onRun }: { count: number; bulk: BulkAction[]; pending: boolean; onClear: () => void; onRun: (b: BulkAction, v?: string) => void }) {
  const quick = bulk.filter((b) => !b.group && b.tone !== "danger");
  const danger = bulk.filter((b) => b.tone === "danger");
  const groups = [...new Set(bulk.filter((b) => b.group).map((b) => b.group!))];
  const btn = "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-bold transition disabled:opacity-50";
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded-xl bg-brand-deep px-2.5 py-2 text-white shadow-[0_10px_30px_-14px_#075e53]">
      <span className="inline-flex h-9 items-center gap-2 rounded-lg bg-white/10 pl-3 pr-1 text-[13px] font-bold">
        {count} selected
        <button type="button" onClick={onClear} className="grid size-7 place-items-center rounded-md hover:bg-white/15" aria-label="Clear selection"><X className="size-4" /></button>
      </span>
      {quick.map((b) => b.options ? (
        <OptionsMenu key={b.op} b={b} pending={pending} onRun={onRun} trigger={<>{b.label} <ChevronDown className="size-3.5" /></>} className={cn(btn, "bg-white text-brand-deep hover:bg-brand-mint")} />
      ) : (
        <button key={b.op} type="button" disabled={pending} onClick={() => onRun(b)} className={cn(btn, "bg-white text-brand-deep hover:bg-brand-mint")}>{b.label}</button>
      ))}
      {groups.map((g) => (
        <Dropdown.Root modal={false} key={g}>
          <Dropdown.Trigger disabled={pending} className={cn(btn, "bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/20 data-[state=open]:bg-white/20")}>{g} <ChevronDown className="size-3.5" /></Dropdown.Trigger>
          <Dropdown.Portal>
            <Dropdown.Content align="start" sideOffset={6} className={menuCls}>
              {bulk.filter((b) => b.group === g).map((b) => b.options ? (
                <Dropdown.Sub key={b.op}>
                  <Dropdown.SubTrigger className={itemCls}>{b.label} <ChevronRight className="size-4 text-muted" /></Dropdown.SubTrigger>
                  <Dropdown.Portal>
                    <Dropdown.SubContent sideOffset={6} className={cn(menuCls, "max-h-80 overflow-y-auto")}>
                      {b.options.map(([v, l]) => <Dropdown.Item key={v} onSelect={() => onRun(b, v)} className={itemCls}>{l}</Dropdown.Item>)}
                    </Dropdown.SubContent>
                  </Dropdown.Portal>
                </Dropdown.Sub>
              ) : (
                <Dropdown.Item key={b.op} onSelect={() => onRun(b)} className={itemCls}>{b.label}</Dropdown.Item>
              ))}
            </Dropdown.Content>
          </Dropdown.Portal>
        </Dropdown.Root>
      ))}
      {pending && <Loader2 className="size-4 animate-spin" />}
      {danger.map((b) => (
        <button key={b.op} type="button" disabled={pending} onClick={() => onRun(b)} className={cn(btn, "ml-auto bg-accent text-white hover:bg-accent-dark")}><Trash2 className="size-4" /> {b.label}</button>
      ))}
    </div>
  );
}

function OptionsMenu({ b, pending, onRun, trigger, className }: { b: BulkAction; pending: boolean; onRun: (b: BulkAction, v?: string) => void; trigger: React.ReactNode; className: string }) {
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger disabled={pending} className={className}>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="start" sideOffset={6} className={cn(menuCls, "max-h-80 overflow-y-auto")}>
          {b.options!.map(([v, l]) => <Dropdown.Item key={v} onSelect={() => onRun(b, v)} className={itemCls}>{l}</Dropdown.Item>)}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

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
          <input type="checkbox" aria-label="Select all on this page" className="size-4 accent-[#0d9482]" checked={table.getIsAllRowsSelected()} ref={(el) => { if (el) el.indeterminate = table.getIsSomeRowsSelected(); }} onChange={table.getToggleAllRowsSelectedHandler()} />
        ),
        cell: ({ row }) => <input type="checkbox" aria-label="Select row" className="size-4 accent-[#0d9482]" checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()} />,
      },
      ...columns,
    ],
    [columns],
  );
  const table = useReactTable({ data: rows, columns: cols, getRowId: (r) => r.id, state: { rowSelection: selection, columnVisibility: visibility }, onRowSelectionChange: setSelection, onColumnVisibilityChange: setVisibility, getCoreRowModel: getCoreRowModel(), enableRowSelection: true });
  const ids = Object.keys(selection).filter((k) => selection[k]);
  const runBulk = (b: BulkAction, value?: string) => {
    if (!onBulk) return;
    const opt = value ? (b.options?.find(([x]) => x === value)?.[1] ?? value) : "";
    if (b.confirm && !window.confirm(b.confirm.replace("{n}", String(ids.length)).replace("{v}", opt))) return;
    start(async () => {
      const r = await onBulk(ids, value ? `${b.op}:${value}` : b.op);
      setMsg(r.message ?? null);
      setSelection({});
      router.refresh();
    });
  };

  return (
    <div>
      <div className={cn("mb-3 flex flex-wrap items-center gap-2", ids.length > 0 && "sticky top-2 z-20")}>
        {ids.length > 0 && onBulk ? (
          <BulkBar count={ids.length} bulk={bulk} pending={pending} onClear={() => setSelection({})} onRun={runBulk} />
        ) : (
          msg && <p className="text-sm text-brand" role="status">{msg}</p>
        )}
        <div className="ml-auto flex gap-2">
          <button onClick={() => router.refresh()} className="grid size-9 place-items-center rounded-lg border border-line bg-white" aria-label="Refresh"><RefreshCw className="size-4" /></button>
          <Dropdown.Root modal={false}>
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
      <div className="max-w-full overflow-x-auto overscroll-x-contain rounded-xl bg-white shadow-[0_2px_6px_#22303e0d]">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-[#eceef1] bg-[#fafbfc]">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => <th key={h.id} className={cn("px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-[#8592a3]", h.id === "actions" && "sticky right-0 z-20 bg-[#fafbfc]")}><span className={h.id === "actions" ? "sr-only" : undefined}>{flexRender(h.column.columnDef.header, h.getContext())}</span></th>)}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((r) => (
                <tr key={r.id} className={cn("border-b border-[#eceef1] align-top last:border-0", r.getIsSelected() && "bg-brand-mint/40")}>
                  {r.getVisibleCells().map((c) => <td key={c.id} className={cn("px-4 py-3", c.column.id === "actions" && "sticky right-0 z-10 whitespace-nowrap bg-white shadow-[-10px_0_14px_-14px_#22303e66]")}>{flexRender(c.column.columnDef.cell, c.getContext())}</td>)}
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
