import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/site/auth-forms";

export const metadata: Metadata = { title: "List your company", robots: { index: false } };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-3xl font-extrabold">List your company</h1>
      <p className="mb-7 mt-1.5 text-muted">Create an account, then add your company profile. Listings go live after a quick review.</p>
      <SignupForm />
      <p className="mt-6 text-center text-sm text-muted">
        Already listed? <Link href="/login" className="font-bold text-brand hover:underline">Sign in</Link>
      </p>
    </>
  );
}
