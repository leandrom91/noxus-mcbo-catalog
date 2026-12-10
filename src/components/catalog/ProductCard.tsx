"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, Plus } from "lucide-react";
import { formatPrice } from "@/config/brand";
import type { Product } from "@/modules/catalog/domain/types";
import { isProductInStock } from "@/modules/catalog/infrastructure/mock-catalog-repository";
import { CATEGORY_LABELS } from "@/modules/catalog/schemas/product.schema";
import { Badge } from "@/components/ui/Badge";
import { useCart } from "./CartProvider";

export interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { addItem } = useCart();
  const inStock = isProductInStock(product);
  const totalStock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
  const primaryImage = product.images[0] ?? "/images/products/category-accessories.svg";
  const primaryVariant = product.variants[0];
  const canQuickAdd = product.variants.length === 1 && inStock && primaryVariant !== undefined;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 hover:border-[#525252] hover:shadow-lg hover:shadow-black/40">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--bg-subtle)]">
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
              "object-cover transition-transform duration-300 group-hover:scale-[1.03]",
              !inStock ? "opacity-60 grayscale-[35%]" : "",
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
        </div>

        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Vista rápida de ${product.name}`}
          className="absolute right-2.5 bottom-2.5 inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[#101010]/90 px-2.5 text-[11px] font-semibold text-[#F2F2F2] shadow-xs backdrop-blur-xs transition-all duration-200 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]"
        >
          <Eye className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Ver</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[var(--text-secondary)]">
            <span className="truncate uppercase tracking-wider">
              {CATEGORY_LABELS[product.category]}
            </span>
            {primaryVariant ? (
              <span className="shrink-0 font-mono text-[10px]">{primaryVariant.sku}</span>
            ) : null}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="mt-1 line-clamp-2 font-display text-[0.9rem] leading-snug font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--text-secondary)] sm:text-[0.95rem]"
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
              onClick={() => addItem(product, primaryVariant, 1)}
              aria-label={`Agregar ${product.name} al pedido`}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[var(--brand-primary)] text-[#F2F2F2] transition-all duration-200 hover:bg-[var(--brand-primary-hover)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]"
            >
              <Plus className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
