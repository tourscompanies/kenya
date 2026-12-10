import { LogOut } from "lucide-react";
import { Sidebar, type NavItem } from "./sidebar";

export function DashboardShell({ items, section, name, email, children }: { items: NavItem[]; section: string; name: string; email: string; children: React.ReactNode }) {
  const initials = (name || email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
  return (
    <div className="min-h-dvh bg-[#f5f5f9]">
      <Sidebar items={items} section={section} />
      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-20 px-4 pt-3 md:px-6">
          <div className="flex h-[60px] items-center justify-end gap-4 rounded-xl bg-white/95 px-5 pl-16 shadow-[0_0_10px_#22303e0f] backdrop-blur lg:pl-5">
            <div className="text-right leading-tight">
              <p className="text-sm font-bold">{name || "Account"}</p>
              <p className="text-xs text-muted">{email}</p>
            </div>
            <span className="grid size-10 place-items-center rounded-full bg-brand text-sm font-bold text-white">{initials}</span>
            <form action="/auth/signout" method="post">
              <button className="grid size-9 place-items-center rounded-lg text-muted hover:bg-[#f2f4f2]" aria-label="Sign out" title="Sign out"><LogOut className="size-5" /></button>
            </form>
          </div>
        </header>
        <main className="px-4 py-6 md:px-6">{children}</main>
      </div>
    </div>
  );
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

export function StatCard({ label, value, hint, tone = "brand" }: { label: string; value: string | number; hint?: string; tone?: "brand" | "accent" | "amber" | "blue" }) {
  const tones = { brand: "bg-brand-mint text-brand", accent: "bg-accent-soft text-accent", amber: "bg-[#fff2d6] text-[#b26b00]", blue: "bg-[#e7f1ff] text-[#2f6fd6]" };
  return (
    <div className="rounded-xl bg-white p-5 shadow-[0_2px_6px_#22303e0d]">
      <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${tones[tone]}`}>{label}</span>
      <p className="mt-3 text-3xl font-extrabold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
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
