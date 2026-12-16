"use client";
import { useEffect } from "react";

/** Keeps a referral code from /pricing?ref=CODE for 60 days, so the referrer gets credit when this business pays. */
export function RefCapture() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (code && /^[A-Za-z0-9]{4,12}$/.test(code)) document.cookie = `tck_ref=${code.toUpperCase()}; path=/; max-age=${60 * 86400}; samesite=lax`;
  }, []);
  return null;
}
