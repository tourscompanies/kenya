import type { Metadata, Viewport } from "next";
import Script from "next/script";
import localFont from "next/font/local";
import { siteUrl } from "@/lib/utils";
import "./globals.css";

// Urbanist (SIL Open Font License), self-hosted so builds never depend on Google Fonts.
const urbanist = localFont({
  src: [
    { path: "./fonts/urbanist-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/urbanist-latin-wght-italic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--font-urbanist",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Tour Companies in Kenya | Find Safari & Travel Agencies", template: "%s | Tour Companies Kenya" },
  description:
    "Explore tour companies, travel agencies and safari operators in Kenya. Compare services and packages, discover destinations and plan your next Kenyan adventure.",
  openGraph: { type: "website", siteName: "Tour Companies Kenya", locale: "en_KE" },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = { themeColor: "#118743" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ga = process.env.NEXT_PUBLIC_GA_ID;
  return (
    <html lang="en-KE" className={urbanist.variable}>
      <body className="font-sans text-[15px] leading-relaxed antialiased">
        {children}
        {ga && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
            <Script id="ga4" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
