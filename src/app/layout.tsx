import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { BRAND_CONFIG } from "@/config/brand";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND_CONFIG.name} (${BRAND_CONFIG.handle}) — Catálogo Oficial`,
    template: `%s | ${BRAND_CONFIG.name}`,
  },
  description: BRAND_CONFIG.tagline,
  metadataBase: new URL(BRAND_CONFIG.siteUrl),
  openGraph: {
    title: `${BRAND_CONFIG.name} (${BRAND_CONFIG.handle}) — Catálogo`,
    description: BRAND_CONFIG.tagline,
    type: "website",
    locale: "es_VE",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${plusJakarta.variable} ${spaceGrotesk.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
        {children}
      </body>
    </html>
  );
}
