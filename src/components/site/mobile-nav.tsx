"use client";
import { useState } from "react";
import Link from "next/link";
import { useSignedIn } from "./header-account";
import { Menu, X } from "lucide-react";

export function MobileNav({ links: base }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const signedIn = useSignedIn();
  const links = [...base, ...(signedIn ? [{ href: "/dashboard", label: "Dashboard" }] : [{ href: "/get-listed", label: "List your company" }, { href: "/login", label: "Sign in" }])];
  return (
    <>
      <button
        className="p-2.5 text-brand xl:hidden"
        aria-label="Toggle navigation"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      {open && (
        <nav className="absolute inset-x-0 top-full flex flex-col gap-4 border-b border-line bg-white px-6 py-4 shadow-soft xl:hidden">
          {links.map((l) => (
            <Link key={l.href + l.label} href={l.href} className="font-semibold" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
