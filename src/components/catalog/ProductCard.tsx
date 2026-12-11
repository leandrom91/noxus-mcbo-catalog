"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Eye, Plus } from "lucide-react";
import { formatPrice } from "@/config/brand";
import { isProductInStock } from "@/modules/catalog/domain/filter-products";
import type { Product } from "@/modules/catalog/domain/types";
import { getCategoryLabel } from "@/modules/catalog/schemas/product.schema";
import { Badge } from "@/components/ui/Badge";
import { useCart } from "./CartProvider";

export interface ProductCardProps {
  product: Product;
  categoryLabelMap?: Readonly<Record<string, string>>;
  onQuickView: (product: Product) => void;
}

export function ProductCard({ product, categoryLabelMap, onQuickView }: ProductCardProps) {
  const { items, addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const inStock = isProductInStock(product);
  const totalStock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
  const primaryImage = product.images[0] ?? "/images/products/category-accessories.svg";
  const primaryVariant = product.variants[0];
  const canQuickAdd = product.variants.length === 1 && inStock && primaryVariant !== undefined;

  const cartQty = items
    .filter((item) => item.productId === product.id)
    .reduce((sum, item) => sum + item.quantity, 0);

  const handleQuickAdd = () => {
    if (!canQuickAdd) return;
    addItem(product, primaryVariant, 1);
    setJustAdded(true);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      timerRef.current = null;
    }, 1200);
  };

  return (
    <article className="group flex w-full flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--brand-primary)]/80 hover:shadow-xl hover:shadow-black/60">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--bg-charcoal)]">
        <Link
          href={`/products/${product.slug}`}
          className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--brand-primary)]"
        >
          <Image
            src={primaryImage}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={[
              "object-cover transition-transform duration-300 group-hover:scale-[1.04]",
              !inStock ? "opacity-55 grayscale-[35%]" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        </Link>

        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {!inStock ? (
            <Badge variant="error">Agotado</Badge>
          ) : totalStock === 1 ? (
            <Badge variant="accent">Pieza única</Badge>
          ) : null}
          {cartQty > 0 ? (
            <Badge variant="dark">En pedido ({cartQty})</Badge>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Vista rápida de ${product.name}`}
          className="absolute right-2.5 bottom-2.5 inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#4A4A4A] bg-[#1b1b1b]/95 px-2.5 text-[11px] font-semibold text-[#F2F2F2] shadow-xs backdrop-blur-xs transition-all duration-200 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]"
        >
          <Eye className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Ver</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--text-secondary)]">
            <span className="truncate uppercase tracking-wider">
              {getCategoryLabel(product.category, categoryLabelMap)}
            </span>
            {primaryVariant ? (
              <span className="shrink-0 font-mono text-[10px]">{primaryVariant.sku}</span>
            ) : null}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="mt-1 line-clamp-2 font-display text-[0.9rem] leading-snug font-semibold text-[var(--text-primary)] transition-colors hover:text-white sm:text-[0.95rem]"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-[1.05rem] font-bold leading-none tabular-nums text-[var(--text-primary)]">
              {formatPrice(product.priceCents)}
            </span>
            {primaryVariant ? (
              <span className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Talla {primaryVariant.size}
              </span>
            ) : null}
          </div>

          {canQuickAdd ? (
            <button
              type="button"
              onClick={handleQuickAdd}
              aria-label={`Agregar ${product.name} al pedido`}
              className={[
                "inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#F2F2F2] transition-all duration-200 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]",
                justAdded
                  ? "bg-[var(--whatsapp-cta)]"
                  : "bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)]",
              ].join(" ")}
            >
              {justAdded ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
