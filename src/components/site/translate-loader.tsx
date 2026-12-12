"use client";
import { useEffect } from "react";

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: { translate?: { TranslateElement: new (opts: Record<string, unknown>, el: string) => unknown } };
  }
}

/**
 * Loads Google's website translator only when a visitor has picked a language other than English, so English
 * visitors download nothing extra. Google reads the "googtrans" cookie set by the language switcher.
 */
export function TranslateLoader() {
  useEffect(() => {
    const m = document.cookie.match(/(?:^|;\s*)googtrans=([^;]+)/);
    const lang = m ? decodeURIComponent(m[1]).split("/").pop() : "";
    if (!lang || lang === "en") return;
    // Google rewrites text nodes; make React tolerate nodes it moved, so pages don't crash while translated.
    patchDomForTranslation();
    document.documentElement.lang = lang;
    if (lang === "ar") document.documentElement.dir = "rtl";
    window.googleTranslateElementInit = () => {
      if (!window.google?.translate) return;
      new window.google.translate.TranslateElement({ pageLanguage: "en", autoDisplay: false }, "google_translate_element");
    };
    if (!document.getElementById("gt-script")) {
      const s = document.createElement("script");
      s.id = "gt-script";
      s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      s.async = true;
      document.body.appendChild(s);
    }
  }, []);
  return <div id="google_translate_element" className="hidden" aria-hidden />;
}

let patched = false;
function patchDomForTranslation() {
  if (patched || typeof Node !== "function" || !Node.prototype) return;
  patched = true;
  const removeChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child) as T;
  };
  const insertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) return insertBefore.call(this, node, null) as T;
    return insertBefore.call(this, node, ref) as T;
  };
}
