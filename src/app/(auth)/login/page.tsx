import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/site/auth-forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = sp.next ? `&next=${encodeURIComponent(sp.next)}` : "";
  return (
    <>
      <h1 className="text-[25px] font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[28px]">Log in to your account</h1>
      <p className="mb-6 mt-2 text-sm leading-relaxed text-muted">Welcome back. Choose how you want to sign in.</p>
      <LoginForm next={sp.next} linkError={sp.error === "link"} />
      <div className="mt-6 space-y-2 text-center text-xs leading-relaxed text-muted">
        <p>Don’t have an account? <Link href={`/signup?type=customer${next}`} className="font-bold text-brand hover:underline">Create an account</Link></p>
        <p>Tourism business? <Link href={`/signup?type=company${next}`} className="font-bold text-brand hover:underline">Register your business</Link></p>
      </div>
    </>
  );
}
