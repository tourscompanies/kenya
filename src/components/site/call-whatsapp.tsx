import { Phone } from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";
import { whatsappFor } from "@/lib/utils";
import { cn } from "@/lib/utils";

/** Big Call and WhatsApp buttons for a single listing page. Clicks are counted by <Track>. */
export function CallWhatsApp({ phone, whatsapp, message, className }: { phone?: string | null; whatsapp?: string | null; message: string; className?: string }) {
  const wa = whatsappFor(whatsapp, phone);
  if (!phone && !wa) return null;
  return (
    <div className={cn("flex flex-wrap gap-2.5", className)}>
      {phone && (
        <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white transition hover:bg-[#0b7b6c] sm:flex-none">
          <Phone className="size-4" /> Call {phone}
        </a>
      )}
      {wa && (
        <a href={`https://wa.me/${wa}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#25d366] px-5 text-sm font-bold text-white transition hover:bg-[#1ebe5b] sm:flex-none">
          <WhatsAppIcon className="size-5" /> WhatsApp
        </a>
      )}
    </div>
  );
}
