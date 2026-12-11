"use client";
import { ArrowUpRight } from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";
import { cn } from "@/lib/utils";

/**
 * "Send enquiry on WhatsApp" button: opens WhatsApp with the form details already typed into the message.
 * `buildMessage` runs at click time so it picks up whatever the traveller has filled in.
 */
export function WhatsAppEnquiryButton({ number, companyId, companyName, buildMessage, disabled, viaSite }: { number: string; companyId?: string; companyName: string; buildMessage: () => string; disabled?: boolean; viaSite?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        const url = `https://wa.me/${number}?text=${encodeURIComponent(buildMessage())}`;
        window.open(url, "_blank", "noopener");
        try { if (companyId) navigator.sendBeacon?.("/api/track", JSON.stringify({ event: "whatsapp_click", company: companyId })); } catch { /* analytics only */ }
      }}
      className={cn(
        "group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border-[1.5px] border-[#25d366]/40 bg-[#effbf3] px-4 py-3 text-left text-[#0b7b6c] transition hover:-translate-y-0.5 hover:border-[#25d366] hover:bg-[#25d366] hover:text-white hover:shadow-[0_14px_30px_-14px_#25d366] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25d366] focus-visible:ring-offset-2 active:translate-y-0 disabled:pointer-events-none disabled:opacity-60",
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#25d366] text-white transition group-hover:bg-white group-hover:text-[#25d366]">
        <WhatsAppIcon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-extrabold leading-tight">Send enquiry on WhatsApp</span>
        <span className="block truncate text-xs font-medium opacity-80">{viaSite ? `via Tour Companies Kenya, about ${companyName}` : `to ${companyName}`}</span>
      </span>
      <ArrowUpRight className="size-5 shrink-0 opacity-70 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
    </button>
  );
}
