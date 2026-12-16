"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Inbox, Package, TrendingUp, Building2 } from "@/lib/icons";

const links = [
  ["", "Home", Home],
  ["/enquiries", "Inbox", Inbox],
  ["/packages", "Tours", Package],
  ["/analytics", "Stats", TrendingUp],
  ["/profile", "Profile", Building2],
] as const;

export function CompanyNav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Business shortcuts" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-1 pt-1.5 pb-[max(6px,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_#0b2a1c0a] lg:hidden">
      <div className="mx-auto flex max-w-xl">
        {links.map(([suffix, label, Icon]) => {
          const href = "/dashboard/company" + suffix;
          const active = path === href || (!!suffix && path.startsWith(href + "/"));
          return (
            <Link prefetch={false} key={href} href={href} aria-current={active ? "page" : undefined}
              className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold text-[#50635d] aria-[current=page]:bg-[#e0f4ed] aria-[current=page]:text-[#066659]">
              <span className="relative">
                <Icon className="size-5" />
                {suffix === "/enquiries" && unread > 0 && (
                  <span className="absolute -right-3 -top-1.5 rounded-full bg-[#bf4007] px-1 text-xs text-white" aria-label={`${unread} new enquiries`}>{unread > 99 ? "99+" : unread}</span>
                )}
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
