import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/site/auth-forms";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const type = (await searchParams).type === "customer" ? "customer" : "company";
  return (
    <>
      <h1 className="text-3xl font-extrabold">Create your account</h1>
      <p className="mb-7 mt-1.5 text-muted">Travellers can save tours and follow their enquiries. Businesses add a profile that goes live after a quick review.</p>
      <SignupForm defaultType={type} />
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-bold text-brand hover:underline">Sign in</Link>
      </p>
    </>
  );
}
