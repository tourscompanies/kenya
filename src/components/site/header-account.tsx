"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, UserRound } from "@/lib/icons";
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
  if (signedIn !== false) return null;
  return (
    <>
      <Link href="/login" aria-label="Sign in" className="hidden size-10 place-items-center rounded-full border border-line hover:border-brand hover:text-brand xl:grid 2xl:hidden"><UserRound className="size-5" /></Link>
      <Button asChild variant="outline" className="hidden 2xl:inline-flex"><Link href="/login">Sign in</Link></Button>
      <Button asChild size="sm" className="hidden h-10 px-4 sm:inline-flex"><Link href="/get-listed">Get listed <ArrowRight /></Link></Button>
    </>
  );
}
