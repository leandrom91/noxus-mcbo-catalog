"use client";

import Image from "next/image";
import Link from "next/link";
import { Instagram, MessageCircle, ShoppingBag } from "lucide-react";
import { BRAND_CONFIG, buildWhatsAppDirectChatUrl, formatPrice } from "@/config/brand";
import { useCart } from "./CartProvider";

export function Header() {
  const { totalItems, subtotalCents, openDrawer } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[#101010]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="Inicio NOXUS store"
          className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand-primary)]"
        >
          <Image
            src="/images/brand/noxus-logo.png"
            alt="NOXUS store"
            width={132}
            height={44}
            priority
            className="h-8 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.03] sm:h-9"
          />
          <span className="hidden text-xs font-medium tracking-wide text-[var(--text-secondary)] sm:inline">
            {BRAND_CONFIG.handle}
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={BRAND_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visitar Instagram de @noxus_mcbo"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[#343434] focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]"
          >
            <Instagram className="h-4 w-4" />
            <span className="hidden sm:inline">{BRAND_CONFIG.handle}</span>
          </a>

          <a
            href={buildWhatsAppDirectChatUrl()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Escribir por WhatsApp a NOXUS"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--whatsapp-cta)] hover:bg-[#1f2e24] focus-visible:outline-2 focus-visible:outline-[var(--whatsapp-cta)]"
          >
            <MessageCircle className="h-4 w-4 text-[var(--whatsapp-cta)]" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Abrir lista de pedido (${totalItems} artículos, subtotal ${formatPrice(subtotalCents)})`}
            className="relative inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-2.5 text-xs font-semibold text-[#F2F2F2] transition-all duration-200 hover:bg-[var(--brand-primary-hover)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)] sm:gap-2 sm:px-3.5"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span>Pedido</span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#F2F2F2] px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-[#101010]">
              {totalItems}
            </span>
            {totalItems > 0 ? (
              <span className="border-l border-white/25 pl-1.5 font-bold tabular-nums sm:pl-2">
                {formatPrice(subtotalCents)}
              </span>
            ) : null}
          </button>
        </div>
      </div>
    </header>
  );
}
