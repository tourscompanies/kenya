import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "@/lib/icons";
import { ShellClient } from "./shell-client";
import type { NavGroup } from "./sidebar";

export function DashboardShell(p: {
  groups: NavGroup[]; name: string; email: string; roleLabel: string; dashboards: { href: string; label: string }[]; searchAction?: string; children: React.ReactNode;
}) {
  return <ShellClient {...p} />;
}

export function PageTitle({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-[#14231a]">{title}</h1>
        {text && <p className="mt-1 max-w-3xl text-sm text-[#66756b]">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

const TONES = {
  brand: { tile: "bg-[#e3f4f1] text-[#0d9482]", bar: "from-[#0d9482] to-[#14b8a0]" },
  accent: { tile: "bg-[#fdeee6] text-[#EF4300]", bar: "from-[#EF4300] to-[#ff6a2b]" },
  amber: { tile: "bg-[#fff4d9] text-[#b26b00]", bar: "from-[#e0a100] to-[#f6c445]" },
  // Kept for older callers; drawn in brand-neutral colours so dashboards stay on-brand.
  blue: { tile: "bg-[#f1f0eb] text-[#14231f]", bar: "from-[#14231f] to-[#4a5753]" },
  violet: { tile: "bg-[#f1f0eb] text-[#14231f]", bar: "from-[#14231f] to-[#4a5753]" },
} as const;
export type Tone = keyof typeof TONES;

/** KPI tile: tinted icon, big number, one line of context. Links lift on hover. */
export function StatCard({ label, value, hint, tone = "brand", href, icon: Icon }: { label: string; value: string | number; hint?: string; tone?: Tone; href?: string; icon?: LucideIcon }) {
  const t = TONES[tone];
  const body = (
    <>
      <span className={`pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${t.bar} opacity-0 transition group-hover:opacity-100`} />
      <div className="flex items-start justify-between gap-3">
        <span className="text-[13px] font-semibold text-[#66756b]">{label}</span>
        {Icon ? (
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${t.tile}`}><Icon className="size-5" /></span>
        ) : href ? (
          <ArrowUpRight className="size-4 text-[#a3afa6] transition group-hover:text-[#0d9482]" />
        ) : null}
      </div>
      <p className="mt-1.5 text-[28px] font-extrabold leading-none tracking-[-0.03em] text-[#14231a]">{value}</p>
      {hint && <p className="mt-2 text-xs leading-snug text-[#7b887f]">{hint}</p>}
    </>
  );
  const cls = "group relative block min-w-0 overflow-hidden rounded-2xl bg-white p-5 ring-1 ring-[#e7ece5]";
  return href ? (
    <Link href={href} className={`${cls} transition hover:-translate-y-0.5 hover:shadow-[0_1px_2px_#0b2a1c0a,0_16px_32px_-18px_#0b2a1c59]`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Panel({ title, action, children, className = "", icon: Icon }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; icon?: LucideIcon }) {
  return (
    <section className={`min-w-0 rounded-2xl bg-white ring-1 ring-[#e7ece5] shadow-[0_1px_2px_#0b2a1c0a,0_8px_24px_-18px_#0b2a1c40] ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
          <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-[#14231a]">
            {Icon && <span className="grid size-7 place-items-center rounded-lg bg-[#e3f4f1] text-[#0d9482]"><Icon className="size-4" /></span>}
            {title}
          </h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

/** Small "View all" style link for panel headers. */
export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 rounded-full bg-[#f1f5f0] px-3 py-1 text-xs font-bold text-[#0d9482] transition hover:bg-[#0d9482] hover:text-white">
      {children} <ArrowUpRight className="size-3.5" />
    </Link>
  );
}

/** Friendly empty state used inside panels. */
export function EmptyState({ icon: Icon, text, action }: { icon?: LucideIcon; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#dbe3d8] bg-[#fafbf9] px-4 py-8 text-center">
      {Icon && <span className="grid size-10 place-items-center rounded-full bg-white text-[#9aa79e] ring-1 ring-[#e7ece5]"><Icon className="size-5" /></span>}
      <p className="text-sm text-[#7b887f]">{text}</p>
      {action}
    </div>
  );
}

/** Coloured initials, used for people and businesses in lists. */
export function Initials({ name, className = "" }: { name: string; className?: string }) {
  const palette = ["bg-[#e3f4f1] text-[#0d9482]", "bg-[#fdeee6] text-[#EF4300]", "bg-[#e8f1fe] text-[#2f6fd6]", "bg-[#fff4d9] text-[#b26b00]", "bg-[#f0ebfe] text-[#6d4ad8]"];
  const code = [...name].reduce((s, c) => s + c.charCodeAt(0), 0);
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
  return <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-xs font-extrabold ${palette[code % palette.length]} ${className}`}>{letters}</span>;
}
