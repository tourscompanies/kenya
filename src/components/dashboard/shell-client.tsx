"use client";
import { useState } from "react";
import { Sidebar, type NavGroup } from "./sidebar";
import { Breadcrumbs, Topbar } from "./topbar";

export function ShellClient(p: {
  groups: NavGroup[]; name: string; email: string; roleLabel: string; dashboards: { href: string; label: string }[]; searchAction?: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh bg-[#f5f6fa] text-[#17251d]">
      <Sidebar groups={p.groups} open={open} onClose={() => setOpen(false)} />
      <div className="transition-[padding] lg:pl-[var(--sb-w,264px)]">
        <Topbar name={p.name} email={p.email} roleLabel={p.roleLabel} dashboards={p.dashboards} searchAction={p.searchAction} onMenu={() => setOpen(true)} />
        <main className="px-4 py-6 md:px-6">
          <Breadcrumbs />
          {p.children}
        </main>
      </div>
    </div>
  );
}
