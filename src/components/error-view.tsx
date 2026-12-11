"use client";
import { useEffect } from "react";

/** After a redeploy an open tab may ask for files that no longer exist; a single reload fixes it. */
function isStaleBuild(e: Error) {
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|Failed to find Server Action|deployment/i.test(`${e.name} ${e.message}`);
}

export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const stale = isStaleBuild(error);
  useEffect(() => {
    console.error("Page error:", error);
    if (!stale) return;
    try {
      const key = "tck.reloaded-at";
      const last = Number(sessionStorage.getItem(key) ?? 0);
      if (Date.now() - last > 30_000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  }, [error, stale]);
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#CF2028]">{stale ? "Updating" : "Something went wrong"}</p>
      <h1 className="mt-2 text-2xl font-extrabold text-[#14231a]">{stale ? "Loading the latest version…" : "This page didn’t load properly"}</h1>
      <p className="mt-2 text-sm text-[#5b6b60]">{stale ? "The site was just updated. If nothing happens, reload the page." : "Please try again. If it keeps happening, reload the page."}</p>
      <div className="mt-6 flex gap-2">
        <button onClick={() => reset()} className="h-11 rounded-xl bg-[#118743] px-5 text-sm font-bold text-white hover:bg-[#0d6b35]">Try again</button>
        <button onClick={() => window.location.reload()} className="h-11 rounded-xl border border-[#d9e0d6] bg-white px-5 text-sm font-bold text-[#14231a]">Reload page</button>
      </div>
      {error.digest && <p className="mt-4 text-[11px] text-[#8a968d]">Reference: {error.digest}</p>}
    </div>
  );
}
