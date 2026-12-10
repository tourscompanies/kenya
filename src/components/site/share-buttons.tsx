"use client";
import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { WhatsAppIcon } from "./whatsapp-icon";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const cls = "grid size-9 place-items-center rounded-full border border-line bg-white text-[#46564d] hover:border-brand hover:text-brand";
  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-xs font-bold text-current opacity-80">Share</span>
      <a className={cls} href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noopener" aria-label="Share on WhatsApp"><WhatsAppIcon /></a>
      <a className={cls} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener" aria-label="Share on Facebook">
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden><path d="M14 8V6.5c0-.7.5-1 1-1h2V2h-3c-3 0-4 2-4 4.5V8H8v3.5h2V22h4V11.5h2.7L17 8h-3Z" /></svg>
      </a>
      <a className={cls} href={`https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener" aria-label="Share on X">
        <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden><path d="M17.8 2h3.3l-7.2 8.2L22.4 22h-6.6l-5.2-6.8L4.7 22H1.4l7.7-8.8L1 2h6.8l4.7 6.2L17.8 2Zm-1.2 18h1.8L6.5 3.9H4.6L16.6 20Z" /></svg>
      </a>
      <button
        type="button"
        className={cls}
        aria-label="Copy link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {}
        }}
      >
        {copied ? <Check className="size-4 text-brand" /> : <Link2 className="size-4" />}
      </button>
    </div>
  );
}
