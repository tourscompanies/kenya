"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart, UserRound } from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

/**
 * Signed-in / signed-out buttons in the header. Read from the browser session (no server round trip),
 * so every public page can be served from cache.
 */
export function useSignedIn() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    const sb = createClient();
    sb.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);
  return signedIn;
}

export function HeaderAccount() {
  const signedIn = useSignedIn();
  if (signedIn === null) return <span className="hidden h-10 w-[72px] shrink-0 sm:block sm:w-[150px]" aria-hidden />;
  return signedIn ? (
    <>
      <Link href="/dashboard/customer/saved" aria-label="Saved" className="hidden size-10 place-items-center rounded-full hover:bg-brand-mint md:grid"><Heart className="size-5" /></Link>
      <Link href="/dashboard" aria-label="My account" className="hidden size-10 place-items-center rounded-full hover:bg-brand-mint md:grid"><UserRound className="size-5" /></Link>
      <Button asChild size="sm" className="header-dashboard h-9 shrink-0 whitespace-nowrap px-1.5 text-[10px] sm:h-10 sm:px-4 sm:text-sm"><Link href="/dashboard">Dashboard <ArrowRight className="hidden sm:inline" /></Link></Button>
    </>
  ) : (
    <>
      <Link href="/login" aria-label="Sign in" className="hidden size-10 place-items-center rounded-full border border-line hover:border-brand hover:text-brand xl:grid 2xl:hidden"><UserRound className="size-5" /></Link>
      <Button asChild variant="outline" className="hidden 2xl:inline-flex"><Link href="/login">Sign in</Link></Button>
      <Button asChild size="sm" className="hidden h-10 px-4 sm:inline-flex"><Link href="/get-listed">Get listed <ArrowRight /></Link></Button>
    </>
  );
}
