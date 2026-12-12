/**
 * Languages offered in the switcher, chosen from Kenya's leading visitor markets (Tourism Sector Performance
 * Reports 2024–2025: USA, Uganda, Tanzania, UK, India, Italy, China, Germany, France, plus growth markets such as
 * Somalia, Spain/Latin America, Portugal/Brazil, the Netherlands, Japan and the Gulf).
 * `code` is the Google Translate language code; `flag` is a file in /public/flags/lang.
 */
export const LANGUAGES = [
  { code: "en", name: "English (Kenya)", native: "English (Kenya)", flag: "ke" },
  { code: "sw", name: "Swahili", native: "Kiswahili", flag: "ke" },
  { code: "fr", name: "French", native: "Français", flag: "fr" },
  { code: "de", name: "German", native: "Deutsch", flag: "de" },
  { code: "it", name: "Italian", native: "Italiano", flag: "it" },
  { code: "es", name: "Spanish", native: "Español", flag: "es" },
  { code: "pt", name: "Portuguese", native: "Português", flag: "pt" },
  { code: "nl", name: "Dutch", native: "Nederlands", flag: "nl" },
  { code: "zh-CN", name: "Chinese", native: "中文", flag: "cn" },
  { code: "ja", name: "Japanese", native: "日本語", flag: "jp" },
  { code: "hi", name: "Hindi", native: "हिन्दी", flag: "in" },
  { code: "ar", name: "Arabic", native: "العربية", flag: "sa" },
  { code: "so", name: "Somali", native: "Soomaali", flag: "so" },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];
export const LANG_COOKIE = "googtrans";
