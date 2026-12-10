"use client";

import { CheckCircle2, X } from "lucide-react";
import { formatPrice } from "@/config/brand";
import { useCart } from "./CartProvider";

export function CartToast() {
  const { toast, subtotalCents, totalItems, dismissToast, openDrawer } = useCart();

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 z-50 w-[calc(100%-2rem)] max-w-sm animate-[toastIn_220ms_ease-out] sm:bottom-6"
    >
      <div className="flex items-start gap-3 rounded-xl border border-[#454545] border-l-4 border-l-[var(--brand-primary)] bg-[#242424]/95 p-3.5 text-[#F2F2F2] shadow-2xl shadow-black/70 backdrop-blur-md">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--whatsapp-cta)]" />

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold tracking-wide text-[#F2F2F2]">
            Agregado a tu pedido ({toast.quantity})
          </p>
          <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
            {toast.productName}
          </p>

          <div className="mt-2.5 flex items-center gap-3">
            <button
              type="button"
              onClick={openDrawer}
              className="cursor-pointer rounded-md bg-[var(--brand-primary)] px-2.5 py-1 text-[11px] font-semibold text-[#F2F2F2] transition-colors hover:bg-[var(--brand-primary-hover)]"
            >
              Ver pedido ({totalItems} · {formatPrice(subtotalCents)})
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={dismissToast}
          aria-label="Cerrar notificación"
          className="cursor-pointer rounded p-1 text-[var(--text-secondary)] transition-colors hover:bg-[#343434] hover:text-[#F2F2F2]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
