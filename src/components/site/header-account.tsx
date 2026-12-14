"use client";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import { ArrowRight, UserRound } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

function useHeaderUser() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    const sb = createClient();
    let active = true, authEvent = false;
    sb.auth.getSession().then(({ data }) => { if (active && !authEvent) setUser(data.session?.user ?? null); }).catch(() => { if (active && !authEvent) setUser(null); });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => { authEvent = true; if (active) setUser(session?.user ?? null); });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);
  return user;
}
export function useSignedIn() { const user = useHeaderUser(); return user === undefined ? null : user !== null; }
function displayName(user: User) {
  for (const value of [user.user_metadata.full_name, user.user_metadata.name, user.user_metadata.user_name, user.user_metadata.preferred_username, user.user_metadata.username]) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return user.email?.split("@")[0] || "My account";
}
export function HeaderAccount() {
  const user = useHeaderUser();
  if (user === undefined) return null;
  if (user) {
    const name = displayName(user);
    return <div className="hidden shrink-0 md:flex"><DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild><button type="button" title={name} aria-label={`Account menu for ${name}`} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white pl-1 pr-2 2xl:gap-2 2xl:pr-3 text-sm font-bold text-ink hover:border-brand hover:text-brand"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-mint text-brand"><UserRound className="size-4" /></span><span className="max-w-[120px] truncate xl:max-w-[112px] 2xl:max-w-[200px]">{name}</span><svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-3 shrink-0"><path d="m4 6 4 4 4-4" /></svg></button></DropdownMenu.Trigger>
      <DropdownMenu.Portal><DropdownMenu.Content align="end" sideOffset={8} collisionPadding={12} className="z-[70] w-56 rounded-xl border border-line bg-white p-1.5 text-sm text-ink shadow-lg">
        <DropdownMenu.Label className="truncate border-b border-line px-3 py-2 font-bold">{name}</DropdownMenu.Label>
        <DropdownMenu.Item asChild><Link href="/dashboard" className="block cursor-pointer rounded-lg px-3 py-2 outline-none data-[highlighted]:bg-brand-mint">My dashboard</Link></DropdownMenu.Item>
        <DropdownMenu.Item asChild><Link href="/dashboard/account" className="block cursor-pointer rounded-lg px-3 py-2 outline-none data-[highlighted]:bg-brand-mint">Account settings</Link></DropdownMenu.Item>
        <DropdownMenu.Separator className="my-1 h-px bg-line" />
        <DropdownMenu.Item onSelect={() => { const form = document.getElementById("desktop-header-signout"); if (form instanceof HTMLFormElement) form.requestSubmit(); }} className="cursor-pointer rounded-lg px-3 py-2 outline-none data-[highlighted]:bg-brand-mint">Sign out</DropdownMenu.Item>
      </DropdownMenu.Content></DropdownMenu.Portal>
      <form id="desktop-header-signout" action="/auth/signout" method="post" />
    </DropdownMenu.Root></div>;
  }
  return <>
    <Button asChild size="sm" className="hidden h-10 px-4 sm:inline-flex md:hidden"><Link href="/get-listed">Get listed <ArrowRight /></Link></Button>
    <div className="hidden shrink-0 items-center gap-1.5 md:flex"><Link href="/login" aria-label="Sign in" title="Sign in" className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-white text-ink hover:border-brand hover:text-brand"><UserRound className="size-[18px]" /></Link><Button asChild size="sm" className="h-9 gap-1.5 px-2.5 2xl:px-4"><Link href="/get-listed">Get listed <ArrowRight /></Link></Button></div>
  </>;
}
