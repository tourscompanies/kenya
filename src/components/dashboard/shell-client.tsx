"use client";
import { useState } from "react";
import { Sidebar, type NavGroup } from "./sidebar";
import { Breadcrumbs, Topbar } from "./topbar";

export function ShellClient(p: {
  groups: NavGroup[]; name: string; email: string; roleLabel: string; dashboards: { href: string; label: string }[]; searchAction?: string; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div data-dash className="min-h-dvh bg-[#f2eee8] bg-[linear-gradient(180deg,#f4efe8_0%,#f1f1ec_45%,#e2efea_100%)] bg-fixed text-[#1d2420]">
      <Sidebar groups={p.groups} open={open} onClose={() => setOpen(false)} />
      <div className="transition-[padding] lg:pl-[calc(var(--sb-w,256px)+2rem)]">
        <Topbar groups={p.groups} name={p.name} email={p.email} roleLabel={p.roleLabel} dashboards={p.dashboards} searchAction={p.searchAction} onMenu={() => setOpen(true)} />
        <main className="mx-auto max-w-[1440px] px-4 pb-10 pt-2 md:px-6 lg:pl-0 lg:pr-6">
          <Breadcrumbs />
          {p.children}
        </main>
      </div>
    </div>
  );
}
