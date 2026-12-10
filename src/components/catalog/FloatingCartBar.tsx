"use client";

import { ShoppingBag } from "lucide-react";
import { formatPrice } from "@/config/brand";
import { useCart } from "./CartProvider";

export function FloatingCartBar() {
  const { totalItems, subtotalCents, openDrawer } = useCart();

  if (totalItems === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 sm:hidden">
      <button
        type="button"
        onClick={openDrawer}
        className="pointer-events-auto flex w-full max-w-md cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[#1b1b1b] px-4 py-3.5 text-[#F2F2F2] shadow-2xl shadow-black/70 transition-transform duration-200 active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-primary)] text-[#F2F2F2]">
            <ShoppingBag className="h-4 w-4" />
          </span>
          <div className="text-left">
            <p className="text-xs font-semibold leading-none">
              Ver pedido ({totalItems} {totalItems === 1 ? "pieza" : "piezas"})
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Toca para enviar por WhatsApp
            </p>
          </div>
        </div>
        <span className="font-display text-base font-bold tabular-nums text-[#F2F2F2]">
          {formatPrice(subtotalCents)}
        </span>
      </button>
    </div>
  );
}
