"use client";
import { useEffect, useState } from "react";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Globe } from "@/lib/icons";
import { LANG_COOKIE, LANGUAGES } from "@/lib/languages";
import { cn } from "@/lib/utils";

/** Reads the language Google Translate is set to (cookie "/en/fr" → "fr"). */
function currentLang(): string {
  const m = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
  const v = m ? decodeURIComponent(m[1]).split("/").pop() : "";
  return v && v !== "en" ? v : "en";
}

function setLang(code: string) {
  const host = location.hostname;
  const root = host.replace(/^www\./, "");
  const domains = ["", host, `.${root}`];
  const expire = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  // Clear any old value on every domain variant first, then set the new one (Google reads it on load)
  for (const d of domains) document.cookie = `${LANG_COOKIE}=; ${expire}; path=/${d ? `; domain=${d}` : ""}`;
  if (code !== "en") {
    const v = `/en/${code}`;
    document.cookie = `${LANG_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax`;
    if (root.includes(".")) document.cookie = `${LANG_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax; domain=.${root}`;
  }
  location.reload();
}

/**
 * Language picker. "compact" is a flag button for the header, "full" shows the language name (footer, menus).
 * "dark" is for dark backgrounds.
 */
export function LanguageSwitcher({ variant = "compact", dark = false, className, align = "end" }: { variant?: "compact" | "full" | "icon" | "header"; dark?: boolean; className?: string; align?: "start" | "end" }) {
  const [lang, setCurrent] = useState("en");
  useEffect(() => setCurrent(currentLang()), []);
  const cur = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger
        translate="no"
        aria-label={`Language: ${cur.name}. Change language`}
        className={cn(
          "notranslate inline-flex items-center gap-1.5 rounded-full font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-brand",
          variant === "icon" ? "size-9 justify-center ring-1" : variant === "header" ? "h-9 shrink-0 gap-1 whitespace-nowrap px-1.5 text-[10.5px] ring-1 sm:gap-1.5 sm:px-3 sm:text-[13px]" : "h-9 whitespace-nowrap px-2.5 text-[13px] ring-1",
          dark ? "text-white ring-white/25 hover:bg-white/10 data-[state=open]:bg-white/10" : "bg-white text-ink ring-line hover:ring-brand data-[state=open]:ring-brand",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG flag */}
        <img src={`/flags/lang/${cur.flag}.svg`} alt="" width={20} height={15} className="h-[15px] w-5 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10" />
        {(variant === "full" || variant === "header") && <span>{cur.native}</span>}
        {variant === "compact" && <span className="uppercase">{cur.code.slice(0, 2)}</span>}
        {variant !== "icon" && <ChevronDown className="size-3 shrink-0 opacity-70 sm:size-3.5" />}
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          translate="no"
          align={align}
          sideOffset={8}
          collisionPadding={12}
          className="notranslate z-[80] max-h-[min(70vh,520px)] w-64 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 text-ink shadow-[0_18px_40px_-16px_#0b2a1c59]"
        >
          <p className="flex items-center gap-2 px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted"><Globe className="size-3.5" /> Choose language</p>
          {LANGUAGES.map((l) => (
            <Dropdown.Item
              key={l.code}
              onSelect={() => l.code !== lang && setLang(l.code)}
              className={cn("flex cursor-pointer select-none items-center gap-3 rounded-xl px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-brand-mint", l.code === lang && "bg-brand-mint/60")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG flag */}
              <img src={`/flags/lang/${l.flag}.svg`} alt="" width={24} height={18} loading="lazy" className="h-[18px] w-6 shrink-0 rounded-[3px] object-cover ring-1 ring-black/10" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-tight">{l.native}</span>
                {l.native !== l.name && <span className="block text-[11px] text-muted">{l.name}</span>}
              </span>
              {l.code === lang && <Check className="size-4 text-brand" />}
            </Dropdown.Item>
          ))}
          <p className="border-t border-line px-2.5 pb-1 pt-2 text-[11px] leading-snug text-muted">Translated automatically by Google. Company details are written by each business.</p>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
