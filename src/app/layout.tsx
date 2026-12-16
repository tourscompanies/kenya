import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteUrl } from "@/lib/utils";
import "./globals.css";
import { TranslateLoader } from "@/components/site/translate-loader";

// Urbanist (SIL Open Font License), self-hosted so builds never depend on Google Fonts.
const urbanist = localFont({
  src: [
    { path: "./fonts/urbanist-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/urbanist-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/urbanist-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/urbanist-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "./fonts/urbanist-latin-800-normal.woff2", weight: "800", style: "normal" },
    { path: "./fonts/urbanist-latin-600-italic.woff2", weight: "600", style: "italic" },
    { path: "./fonts/urbanist-latin-700-italic.woff2", weight: "700", style: "italic" },
  ],
  variable: "--font-urbanist",
  display: "swap",
  preload: true,
});

// Playfair Display for the elegant itinerary layouts (headings only).
const display = localFont({
  src: [
    { path: "./fonts/playfair-display-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/playfair-display-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/playfair-display-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "./fonts/playfair-display-latin-500-italic.woff2", weight: "500", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
  preload: false,
});

// Great Vibes script for the Travel Planner itinerary layout (loaded only where it is used).
const script = localFont({
  src: [{ path: "./fonts/GreatVibes-Regular.woff2", weight: "400", style: "normal" }],
  variable: "--font-script",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Kenya Safari Tours & Tour Companies | Compare Safari Operators", template: "%s | Tour Companies in Kenya" },
  description:
    "Compare Kenya safari tours from Nairobi and the coast, safari operators and travel agents. Check prices and group departures, then contact companies directly with no booking fees.",
  applicationName: "Tour Companies in Kenya",
  openGraph: { type: "website", siteName: "Tour Companies in Kenya", locale: "en_KE" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  verification: { google: "iBapj6TSqxQ8fzHqFwuPlVrLG1TeZ3vHsNupQ7o91C4" },
  other: { "p:domain_verify": "2ce937acb8bd3b8703fd322845824d8a" },
};

export const viewport: Viewport = { themeColor: "#0d9482", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-KE" className={`${urbanist.variable} ${display.variable} ${script.variable}`}>
      <head>
        <script id="google-tag-manager-init" dangerouslySetInnerHTML={{ __html: "window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});" }} />
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WV33MV99" />
      </head>
      <body className="font-sans text-[16px] leading-relaxed antialiased">
        <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-WV33MV99" height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" /></noscript>
        {children}
        <TranslateLoader />
      </body>
    </html>
  );
}
