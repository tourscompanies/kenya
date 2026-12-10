import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/site/auth-forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <h1 className="text-3xl font-extrabold">Welcome back</h1>
      <p className="mb-7 mt-1.5 text-muted">Sign in to manage your listing, packages and enquiries.</p>
      <LoginForm next={sp.next} linkError={sp.error === "link"} />
      <p className="mt-6 text-center text-sm text-muted">
        New here? <Link href="/signup" className="font-bold text-brand hover:underline">List your company</Link>
      </p>
    </>
  );
}
