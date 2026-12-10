"use client";

import Link from "next/link";
import { Instagram, ShoppingBag } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { useCart } from "./CartProvider";

export function Header() {
  const { totalItems, openDrawer } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand-primary)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-primary)] font-display text-sm font-bold tracking-wider text-white transition-transform duration-200 group-hover:scale-105">
            NX
          </span>
          <div className="flex flex-col">
            <span className="font-display text-lg font-bold leading-none tracking-tight text-[var(--text-primary)]">
              {BRAND_CONFIG.name}
            </span>
            <span className="mt-0.5 text-[11px] font-medium tracking-wide text-[var(--text-secondary)]">
              {BRAND_CONFIG.handle}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={BRAND_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visitar Instagram de @noxus_mcbo"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]"
          >
            <Instagram className="h-4 w-4" />
            <span className="hidden sm:inline">{BRAND_CONFIG.handle}</span>
          </a>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Abrir lista de pedido (${totalItems} artículos)`}
            className="relative inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-[#222229] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Pedido</span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--brand-accent)] px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-[var(--brand-primary)]">
              {totalItems}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
