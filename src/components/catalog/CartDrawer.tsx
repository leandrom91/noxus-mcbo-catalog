"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Copy, MessageCircle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import {
  BRAND_CONFIG,
  buildOrderMessage,
  buildWhatsAppOrderUrl,
  formatPrice,
} from "@/config/brand";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { useCart } from "./CartProvider";

export function CartDrawer() {
  const {
    items,
    totalItems,
    subtotalCents,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [copied, setCopied] = useState(false);

  const orderMessage = buildOrderMessage(items, subtotalCents);
  const whatsappUrl = buildWhatsAppOrderUrl(orderMessage);

  const handleCopyForInstagram = async () => {
    if (items.length === 0) return;

    try {
      await navigator.clipboard.writeText(orderMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Drawer
      open={isDrawerOpen}
      onClose={closeDrawer}
      title="Tu lista de pedido"
      subtitle={
        totalItems > 0
          ? `${totalItems} ${totalItems === 1 ? "artículo seleccionado" : "artículos seleccionados"}`
          : "Selecciona piezas para consultar disponibilidad"
      }
      footer={
        items.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--text-secondary)]">Subtotal estimado</span>
              <span className="font-display text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {formatPrice(subtotalCents)}{" "}
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {BRAND_CONFIG.currency}
                </span>
              </span>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--whatsapp-cta)] px-5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--whatsapp-cta)]"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar pedido por WhatsApp
            </a>

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyForInstagram}
                aria-label="Copiar resumen del pedido para Instagram DM"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--whatsapp-cta)]" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar para DM
                  </>
                )}
              </Button>

              <a
                href={BRAND_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-transparent px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Ir a {BRAND_CONFIG.handle}
              </a>
            </div>
          </div>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <p className="mt-4 font-display text-base font-semibold text-[var(--text-primary)]">
            Tu lista está vacía
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
            Agrega franelas, hoodies o accesorios para armar tu consulta rápida por WhatsApp o
            Instagram DM.
          </p>
          <Button variant="primary" size="sm" className="mt-5" onClick={closeDrawer}>
            Explorar catálogo
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearCart}
              className="cursor-pointer text-xs font-medium text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--status-error)] hover:underline"
            >
              Vaciar lista
            </button>
          </div>

          <ul className="divide-y divide-[var(--border-subtle)]">
            {items.map((item) => (
              <li key={item.variantId} className="flex gap-3 py-3.5 first:pt-0">
                <Link
                  href={`/products/${item.productSlug}`}
                  onClick={closeDrawer}
                  className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                >
                  <Image
                    src={item.image}
                    alt={item.productName}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${item.productSlug}`}
                        onClick={closeDrawer}
                        className="block truncate text-sm font-semibold text-[var(--text-primary)] hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        {item.colorHex ? (
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full border border-white/25"
                            style={{ backgroundColor: item.colorHex }}
                            aria-hidden="true"
                          />
                        ) : null}
                        <span>
                          Talla {item.size}
                          {item.colorName ? ` · ${item.colorName}` : ""} ·{" "}
                          <span className="font-mono text-[11px]">{item.sku}</span>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label={`Eliminar ${item.productName}`}
                      className="cursor-pointer rounded p-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--status-error)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        aria-label="Disminuir cantidad"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-7 text-center text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Aumentar cantidad"
                        className="flex h-7 w-7 cursor-pointer items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      {formatPrice(item.unitPriceCents * item.quantity)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Drawer>
  );
}
