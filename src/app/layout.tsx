import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { BRAND_CONFIG } from "@/config/brand";
import { CartDrawer } from "@/components/catalog/CartDrawer";
import { CartProvider } from "@/components/catalog/CartProvider";
import { CartToast } from "@/components/catalog/CartToast";
import { FloatingCartBar } from "@/components/catalog/FloatingCartBar";
import { Header } from "@/components/catalog/Header";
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
        <CartProvider>
          <Header />
          <main className="flex-1 pb-24 sm:pb-12">{children}</main>
          <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-8">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
              <p>
                <span className="font-display font-bold text-[var(--text-primary)]">
                  {BRAND_CONFIG.name}
                </span>{" "}
                · {BRAND_CONFIG.handle} · {BRAND_CONFIG.location}
              </p>
              <a
                href={BRAND_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[var(--text-primary)] underline-offset-4 hover:underline"
              >
                Síguenos en Instagram
              </a>
            </div>
          </footer>
          <CartDrawer />
          <CartToast />
          <FloatingCartBar />
        </CartProvider>
      </body>
    </html>
  );
}
