"use client";
import { useState } from "react";
import { Check, Link2 } from "@/lib/icons";
import { SocialIcon } from "./social-icon";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const cls = "grid size-9 place-items-center rounded-full border border-line bg-white text-[#46564d] hover:border-brand hover:text-brand";
  const brandCls = "grid size-9 place-items-center rounded-full transition hover:-translate-y-0.5 hover:shadow-md";
  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-xs font-bold text-current opacity-80">Share</span>
      <a className={brandCls} href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noopener" aria-label="Share on WhatsApp"><SocialIcon network="whatsapp" size={36} /></a>
      <a className={brandCls} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener" aria-label="Share on Facebook"><SocialIcon network="facebook" size={36} /></a>
      <a className={brandCls} href={`https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener" aria-label="Share on X"><SocialIcon network="x" size={36} /></a>
      <a className={brandCls} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener" aria-label="Share on LinkedIn"><SocialIcon network="linkedin" size={36} /></a>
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
