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
      <div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "brand", href }: { label: string; value: string | number; hint?: string; tone?: "brand" | "accent" | "amber" | "blue"; href?: string }) {
  const tones = { brand: "bg-brand-mint text-brand", accent: "bg-accent-soft text-accent", amber: "bg-[#fff2d6] text-[#b26b00]", blue: "bg-[#e7f1ff] text-[#2f6fd6]" };
  const body = (
    <>
      <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${tones[tone]}`}>{label}</span>
      <p className="mt-3 text-3xl font-extrabold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  const cls = "block rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d]";
  return href ? <a href={href} className={`${cls} transition hover:-translate-y-0.5 hover:shadow-md`}>{body}</a> : <div className={cls}>{body}</div>;
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl bg-white shadow-[0_2px_6px_#22303e0d] ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-[#eceef1] px-5 py-4">
          <h2 className="font-extrabold">{title}</h2>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}
