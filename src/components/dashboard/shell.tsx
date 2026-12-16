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
        <h1 className="text-[24px] font-bold leading-tight tracking-[-0.02em] text-[#1d2420] md:text-[26px]">{title}</h1>
        {text && <p className="mt-1 max-w-3xl text-sm text-[#737a75]">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

// Round icon + soft pill, as in the reference: teal, orange, deep ink and a lighter teal, all from the brand.
const TONES = {
  brand: { tile: "bg-[#0D9482] text-white", pill: "bg-[#e3f4f1] text-[#0b6e61]", bar: "from-[#0d9482] to-[#14b8a0]" },
  accent: { tile: "bg-[#EF4300] text-white", pill: "bg-[#fdeee6] text-[#c23700]", bar: "from-[#EF4300] to-[#ff6a2b]" },
  amber: { tile: "bg-[#f4a261] text-white", pill: "bg-[#fff1e4] text-[#b4560f]", bar: "from-[#f4a261] to-[#f8c08b]" },
  blue: { tile: "bg-[#1d2420] text-white", pill: "bg-[#f1f0eb] text-[#3c4440]", bar: "from-[#1d2420] to-[#4a5753]" },
  violet: { tile: "bg-[#2bb39e] text-white", pill: "bg-[#e3f4f1] text-[#0b6e61]", bar: "from-[#2bb39e] to-[#6fd1c1]" },
} as const;
export type Tone = keyof typeof TONES;

/** KPI tile: round icon, soft label pill, then the number. Links lift on hover. */
export function StatCard({ label, value, hint, tone = "brand", href, icon: Icon }: { label: string; value: string | number; hint?: string; tone?: Tone; href?: string; icon?: LucideIcon }) {
  const t = TONES[tone];
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        {Icon ? <span className={`grid size-11 shrink-0 place-items-center rounded-full ${t.tile}`}><Icon className="size-5" /></span> : <span />}
        {href ? (
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${t.pill}`}>Open <ArrowUpRight className="size-3" /></span>
        ) : null}
      </div>
      <p className="mt-6 text-[14px] text-[#737a75]">{label}</p>
      <p className="mt-1 text-[26px] font-bold leading-none tracking-[-0.02em] text-[#1d2420]">{value}</p>
      {hint && <p className="mt-2 text-xs leading-snug text-[#8a908b]">{hint}</p>}
    </>
  );
  const cls = "group relative block min-w-0 overflow-hidden rounded-[22px] bg-white p-5 shadow-[0_1px_2px_#3b2a1a08,0_14px_30px_-22px_#3b2a1a40] ring-1 ring-[#efebe4]";
  return href ? (
    <Link prefetch={false} href={href} className={`${cls} transition hover:-translate-y-0.5 hover:ring-[#0d9482]/30 hover:shadow-[0_1px_2px_#3b2a1a0a,0_20px_36px_-20px_#0d948266]`}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Panel({ title, action, children, className = "", icon: Icon }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; icon?: LucideIcon }) {
  return (
    <section className={`min-w-0 rounded-[22px] bg-white ring-1 ring-[#efebe4] shadow-[0_1px_2px_#3b2a1a08,0_14px_30px_-22px_#3b2a1a40] ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 px-5 pb-1 pt-5 md:px-6">
          <h2 className="flex items-center gap-2.5 text-[17px] font-bold text-[#1d2420]">
            {Icon && <span className="grid size-8 place-items-center rounded-full bg-[#e3f4f1] text-[#0d9482]"><Icon className="size-4" /></span>}
            {title}
          </h2>
          {action}
        </div>
      )}
      <div className="p-5 md:px-6">{children}</div>
    </section>
  );
}

/** Small "View all" style link for panel headers. */
export function PanelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link prefetch={false} href={href} className="inline-flex items-center gap-1 rounded-full bg-[#fdeee6] px-3.5 py-1.5 text-xs font-semibold text-[#c23700] transition hover:bg-[#EF4300] hover:text-white">
      {children} <ArrowUpRight className="size-3.5" />
    </Link>
  );
}

/** Friendly empty state used inside panels. */
export function EmptyState({ icon: Icon, text, action }: { icon?: LucideIcon; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#e6e1d8] bg-[#fbfaf8] px-4 py-8 text-center">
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
