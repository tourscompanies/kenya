"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { logOutreach } from "@/app/actions/sales";
import { cn } from "@/lib/utils";

type Kind = "claim_message" | "offer_message" | "leads_report" | "renewal_14" | "renewal_3";

/**
 * Opens WhatsApp with a ready-typed message to one business, then logs the contact in the sales pipeline.
 * Messages go one at a time, by a person, never as a broadcast.
 */
export function WaScriptButton({ number, message, companyId, kind, periodKey, label, sent, className }: { number: string | null; message: string; companyId: string; kind: Kind; periodKey: string; label: string; sent?: boolean; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (!number) return <span className="text-xs text-muted">No WhatsApp number</span>;
  return (
    <button
      type="button"
      disabled={pending}
      title={message}
      onClick={() => {
        window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
        start(async () => { await logOutreach(companyId, kind, periodKey); router.refresh(); });
      }}
      className={cn("inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-bold transition disabled:opacity-60", sent ? "bg-[#effbf3] text-[#0b7b6c] ring-1 ring-[#25d366]/40" : "bg-[#25d366] text-white hover:bg-[#1ebe5a]", className)}
    >
      <WhatsAppIcon className="size-3.5" />{sent ? `${label} ✓` : label}
    </button>
  );
}
