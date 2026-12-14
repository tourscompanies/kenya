"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Limit speculative reads to public destinations. Never prefetch checkout,
// dashboard, account, or arbitrary query URLs through this listener.
const publicPage = /^\/(?:companies|packages|hotels|car-hire|blog|experts|counties|contact-us|pricing|for-businesses|partners|plan-safari|top-100-companies)$/;
const detailPage = /^\/(?:companies|packages|hotels|car-hire|blog|experts|counties)\/[^/]+$/;

export function ListingPrefetch() {
  const router = useRouter();
  useEffect(() => {
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    let timer: number | undefined;
    let pending: HTMLAnchorElement | null = null;
    const recent = new Map<string, number>();
    function cancel() {
      window.clearTimeout(timer);
      pending = null;
    }
    function start(event: Event) {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin ||
          link.search || link.hash || link.pathname === location.pathname ||
          (!publicPage.test(link.pathname) && !detailPage.test(link.pathname))) return;
      if (event instanceof PointerEvent && event.type === "pointerover" && event.pointerType !== "mouse") return;
      if (event.type === "pointerover" && pending === link) return;
      cancel();
      const path = link.pathname;
      function warm() {
        const now = Date.now();
        if (!link?.isConnected || document.hidden || connection?.saveData ||
            /2g|3g/.test(connection?.effectiveType ?? "")) return;
        for (const [key, time] of recent) if (now - time > 30000) recent.delete(key);
        if (recent.has(path) || recent.size >= 6) return;
        recent.set(path, now);
        router.prefetch(path);
      }
      if (event.type === "pointerdown") warm();
      else {
        pending = link;
        timer = window.setTimeout(warm, 100);
      }
    }
    function leave(event: PointerEvent | FocusEvent) {
      if (pending && event.target instanceof Node && pending.contains(event.target) &&
          !(event.relatedTarget instanceof Node && pending.contains(event.relatedTarget))) cancel();
    }
    document.addEventListener("pointerover", start);
    document.addEventListener("pointerdown", start);
    document.addEventListener("focusin", start);
    document.addEventListener("pointerout", leave);
    document.addEventListener("focusout", leave);
    return () => {
      cancel();
      document.removeEventListener("pointerover", start);
      document.removeEventListener("pointerdown", start);
      document.removeEventListener("focusin", start);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("focusout", leave);
    };
  }, [router]);
  return null;
}
