"use client";

import { useState } from "react";
import { MessageCircle, Minus, Plus, ShoppingBag, Truck } from "lucide-react";
import { buildSingleProductInquiryMessage, buildWhatsAppOrderUrl } from "@/config/brand";
import type { Product, ProductVariant } from "@/modules/catalog/domain/types";
import { Button } from "@/components/ui/Button";
import { useCart } from "./CartProvider";

export interface VariantPurchaseBoxProps {
  product: Product;
  onAdded?: () => void;
  showDirectWhatsapp?: boolean;
}

function getInitialVariant(product: Product): ProductVariant {
  const firstAvailable = product.variants.find((v) => v.stock > 0);
  const firstVariant = product.variants[0];
  if (!firstVariant) {
    throw new Error(`Product ${product.id} has no variants`);
  }
  return firstAvailable ?? firstVariant;
}

export function VariantPurchaseBox({
  product,
  onAdded,
  showDirectWhatsapp = false,
}: VariantPurchaseBoxProps) {
  const { addItem } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    () => getInitialVariant(product).id,
  );
  const [quantity, setQuantity] = useState<number>(1);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? getInitialVariant(product);

  const isSelectedOutOfStock = selectedVariant.stock <= 0;
  const maxAllowed = Math.max(1, selectedVariant.stock);
  const effectiveQuantity = Math.min(quantity, maxAllowed);

  const handleSelectVariant = (variant: ProductVariant) => {
    setSelectedVariantId(variant.id);
    setQuantity((prev) => Math.max(1, Math.min(prev, Math.max(1, variant.stock))));
  };

  const handleAddToCart = () => {
    if (isSelectedOutOfStock) return;
    addItem(product, selectedVariant, effectiveQuantity);
    onAdded?.();
  };

  const directMessage = buildSingleProductInquiryMessage(
    product.name,
    selectedVariant.size,
    selectedVariant.colorName,
    selectedVariant.sku,
    effectiveQuantity,
    product.priceCents,
  );
  const directWhatsappUrl = buildWhatsAppOrderUrl(directMessage);

  const stockLabel = isSelectedOutOfStock
    ? "Agotado"
    : selectedVariant.stock === 1
      ? "Última unidad disponible"
      : `${selectedVariant.stock} disponibles`;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            {product.variants.length > 1 ? "Seleccionar talla" : "Talla disponible"}
          </span>
          <span
            className={[
              "font-medium",
              isSelectedOutOfStock ? "text-[var(--status-error)]" : "text-[var(--text-secondary)]",
            ].join(" ")}
          >
            {stockLabel}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {product.variants.map((variant) => {
            const isSelected = variant.id === selectedVariant.id;
            const outOfStock = variant.stock <= 0;
            const variantLabel = variant.colorName
              ? `${variant.size} · ${variant.colorName}`
              : `Talla ${variant.size}`;

            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => handleSelectVariant(variant)}
                aria-pressed={isSelected}
                className={[
                  "flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs transition-all duration-200",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]",
                  isSelected
                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[#F2F2F2]"
                    : "border-[var(--border-subtle)] bg-[#242424] text-[var(--text-primary)] hover:border-[var(--text-primary)]",
                  outOfStock && !isSelected ? "opacity-60" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span className="flex items-center gap-2 truncate">
                  {variant.colorHex ? (
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-white/30 ring-1 ring-black/15"
                      style={{ backgroundColor: variant.colorHex }}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className="truncate font-semibold">{variantLabel}</span>
                </span>
                {outOfStock ? (
                  <span
                    className={[
                      "ml-1 shrink-0 text-[10px] font-semibold uppercase",
                      isSelected ? "text-red-300" : "text-[var(--status-error)]",
                    ].join(" ")}
                  >
                    Agotado
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="inline-flex h-11 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <button
            type="button"
            onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
            disabled={isSelectedOutOfStock || effectiveQuantity <= 1}
            aria-label="Disminuir cantidad"
            className="flex h-full w-10 cursor-pointer items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-9 text-center text-sm font-bold tabular-nums text-[var(--text-primary)]">
            {effectiveQuantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((prev) => Math.min(maxAllowed, prev + 1))}
            disabled={isSelectedOutOfStock || effectiveQuantity >= maxAllowed}
            aria-label="Aumentar cantidad"
            className="flex h-full w-10 cursor-pointer items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={isSelectedOutOfStock}
          onClick={handleAddToCart}
        >
          <ShoppingBag className="h-4 w-4" />
          {isSelectedOutOfStock ? "Agotado" : "Agregar al pedido"}
        </Button>
      </div>

      {showDirectWhatsapp && !isSelectedOutOfStock ? (
        <a
          href={directWhatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--whatsapp-cta)] px-4 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--whatsapp-cta)]"
        >
          <MessageCircle className="h-4 w-4" />
          Consultar esta pieza por WhatsApp
        </a>
      ) : null}

      <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
        <Truck className="h-3.5 w-3.5 shrink-0 text-[var(--brand-accent)]" />
        <span>Envíos a nivel nacional | Entregas en Maracaibo, Edo. Zulia.</span>
      </p>
    </div>
  );
}
