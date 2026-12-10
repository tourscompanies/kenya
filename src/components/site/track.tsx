"use client";
import { useEffect } from "react";

type Ids = { company?: string; package?: string; hotel?: string; vehicle?: string };

function send(payload: Record<string, string | undefined>) {
  const data = JSON.stringify(payload);
  if (navigator.sendBeacon?.(`/api/track`, new Blob([data], { type: "text/plain" }))) return;
  fetch("/api/track", { method: "POST", body: data, keepalive: true }).catch(() => {});
}

/** Counts one view of this listing and the contact clicks made on its page. Renders nothing. */
export function Track({ view, ...ids }: Ids & { view: "company_view" | "package_view" | "hotel_view" | "vehicle_view" }) {
  const key = JSON.stringify(ids);
  useEffect(() => {
    const parsed = JSON.parse(key) as Ids;
    send({ event: view, ...parsed, ref: document.referrer || undefined });
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      const event = /wa\.me|whatsapp\.com/i.test(href) ? "whatsapp_click" : href.startsWith("tel:") ? "phone_click" : href.startsWith("mailto:") ? "email_click" : a.dataset.track === "website" ? "website_click" : null;
      if (event) send({ event, ...parsed });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [view, key]);
  return null;
}
