import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteUrl } from "@/lib/utils";
import "./globals.css";
import { TranslateLoader } from "@/components/site/translate-loader";

// Poppins (SIL Open Font License), self-hosted so builds never depend on Google Fonts.
const poppins = localFont({
  src: [
    { path: "./fonts/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/poppins-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "./fonts/poppins-latin-800-normal.woff2", weight: "800", style: "normal" },
    { path: "./fonts/poppins-latin-600-italic.woff2", weight: "600", style: "italic" },
    { path: "./fonts/poppins-latin-700-italic.woff2", weight: "700", style: "italic" },
    { path: "./fonts/poppins-latin-800-italic.woff2", weight: "800", style: "italic" },
  ],
  variable: "--font-poppins",
  display: "swap",
  // Let CSS request only the weights used on the current page.
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Tour Companies in Kenya | Find Safari & Travel Agencies", template: "%s | Tour Companies in Kenya" },
  description:
    "Explore tour companies, travel agencies and safari operators in Kenya. Compare services and packages, discover destinations and plan your next Kenyan adventure.",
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
    <html lang="en-KE" className={poppins.variable}>
      <head>
        <script id="google-tag-manager-init" dangerouslySetInnerHTML={{ __html: "window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});" }} />
        <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WV33MV99" />
      </head>
      <body className="font-sans text-[15px] leading-relaxed antialiased">
        <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-WV33MV99" height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" /></noscript>
        {children}
        <TranslateLoader />
      </body>
    </html>
  );
}
