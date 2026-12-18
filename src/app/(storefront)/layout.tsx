import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next";
import { BRAND_CONFIG } from "@/config/brand";
import { CartDrawer } from "@/components/catalog/CartDrawer";
import { CartProvider } from "@/components/catalog/CartProvider";
import { CartToast } from "@/components/catalog/CartToast";
import { FloatingCartBar } from "@/components/catalog/FloatingCartBar";
import { Header } from "@/components/catalog/Header";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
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
      <Analytics />
    </CartProvider>
  );
}
