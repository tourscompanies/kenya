"use client";
import { useRouter } from "next/navigation";
import { listHref, type ListBase } from "@/lib/county-slugs";

/** GET filter form that goes straight to the clean URL (/hotels/kisumu?stars=4), never ?county=. */
export function CleanGetForm({ base, className, children }: { base: ListBase; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <form
      action={base}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const params = Object.fromEntries([...new FormData(e.currentTarget).entries()].map(([k, v]) => [k, String(v)]));
        router.push(listHref(base, params));
      }}
    >
      {children}
    </form>
  );
}
