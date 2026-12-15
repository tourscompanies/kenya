"use client";

import { useState } from "react";

export const EMBED = '<a href="https://www.tourcompaniesinkenya.co.ke/" rel="sponsored nofollow noopener" target="_blank"><img src="https://www.tourcompaniesinkenya.co.ke/tour-kenya-partner-badge.svg" alt="Featured on Tour Companies in Kenya" width="280" height="76"></a>';

export function BadgeCopy() {
  const [message, setMessage] = useState("");
  return <div className="space-y-3">
    <textarea aria-label="Badge HTML" readOnly value={EMBED} rows={4} className="w-full rounded-xl border border-line bg-paper p-3 font-mono text-sm" />
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(EMBED); setMessage("Copied."); } catch { setMessage("Select and copy the code above."); } }} className="rounded-xl bg-brand px-5 py-3 font-bold text-white">Copy badge code</button>
    <span role="status" className="ml-3 text-sm">{message}</span>
  </div>;
}
