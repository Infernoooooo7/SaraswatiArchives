import type { Metadata, Viewport } from "next";
import {
  Anek_Bangla,
  Anek_Devanagari,
  Anek_Gujarati,
  Anek_Gurmukhi,
  Anek_Kannada,
  Anek_Latin,
  Anek_Malayalam,
  Anek_Odia,
  Anek_Tamil,
  Anek_Telugu,
  Eczar,
  Noto_Nastaliq_Urdu,
} from "next/font/google";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Providers } from "@/components/providers";
import { SITE } from "@/lib/constants";

import "./globals.css";

/*
 * Anek (Ek Type) has a matched design for every major Indian script.
 * Only Latin and the display face preload; the other scripts download on
 * demand through unicode-range when a page actually contains them.
 */
const anekLatin = Anek_Latin({ subsets: ["latin", "latin-ext"], variable: "--font-anek-latin", axes: ["wdth"] });
const eczar = Eczar({ subsets: ["latin", "latin-ext"], variable: "--font-eczar" });
const anekDevanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-anek-devanagari", preload: false });
const anekBangla = Anek_Bangla({ subsets: ["bengali"], variable: "--font-anek-bangla", preload: false });
const anekTamil = Anek_Tamil({ subsets: ["tamil"], variable: "--font-anek-tamil", preload: false });
const anekTelugu = Anek_Telugu({ subsets: ["telugu"], variable: "--font-anek-telugu", preload: false });
const anekKannada = Anek_Kannada({ subsets: ["kannada"], variable: "--font-anek-kannada", preload: false });
const anekMalayalam = Anek_Malayalam({ subsets: ["malayalam"], variable: "--font-anek-malayalam", preload: false });
const anekGujarati = Anek_Gujarati({ subsets: ["gujarati"], variable: "--font-anek-gujarati", preload: false });
const anekGurmukhi = Anek_Gurmukhi({ subsets: ["gurmukhi"], variable: "--font-anek-gurmukhi", preload: false });
const anekOdia = Anek_Odia({ subsets: ["oriya"], variable: "--font-anek-odia", preload: false });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-nastaliq", preload: false });

const fontVariables = [
  anekLatin,
  eczar,
  anekDevanagari,
  anekBangla,
  anekTamil,
  anekTelugu,
  anekKannada,
  anekMalayalam,
  anekGujarati,
  anekGurmukhi,
  anekOdia,
  nastaliq,
]
  .map((f) => f.variable)
  .join(" ");

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE.name}: India's living heritage, told by its people`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: SITE.name,
    description: SITE.description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#0c112c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <a
            href="#main"
            className="bg-haldi text-haldi-foreground sr-only z-50 rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
