"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye } from "lucide-react";
import { formatPrice } from "@/config/brand";
import type { Product } from "@/modules/catalog/domain/types";
import { isProductInStock } from "@/modules/catalog/infrastructure/mock-catalog-repository";
import { CATEGORY_LABELS, TAG_LABELS } from "@/modules/catalog/schemas/product.schema";
import { Badge } from "@/components/ui/Badge";

export interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const inStock = isProductInStock(product);
  const primaryImage = product.images[0] ?? "/images/products/boxy-core-tee.svg";

  const uniqueColors = Array.from(
    new Map(product.variants.map((variant) => [variant.colorHex, variant.colorName])).entries(),
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 hover:border-zinc-300 hover:shadow-md">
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
              !inStock ? "opacity-65 grayscale-[30%]" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          />
        </Link>

        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {!inStock ? (
            <Badge variant="error">Agotado</Badge>
          ) : (
            product.tags.map((tag) => (
              <Badge key={tag} variant={tag === "featured" ? "accent" : "dark"}>
                {TAG_LABELS[tag]}
              </Badge>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Vista rápida de ${product.name}`}
          className="absolute right-2.5 bottom-2.5 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-xs transition-all duration-200 hover:bg-[var(--brand-primary)] hover:text-white focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]"
        >
          <Eye className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Vista rápida</span>
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
            {CATEGORY_LABELS[product.category]}
          </p>
          <Link
            href={`/products/${product.slug}`}
            className="mt-1 block font-display text-[0.95rem] leading-snug font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--text-secondary)] sm:text-base"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[1.05rem] font-bold tabular-nums text-[var(--text-primary)]">
              {formatPrice(product.priceCents)}
            </span>
            {product.compareAtPriceCents ? (
              <span className="text-xs tabular-nums text-[var(--text-secondary)] line-through">
                {formatPrice(product.compareAtPriceCents)}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1" aria-label="Colores disponibles">
            {uniqueColors.map(([hex, name]) => (
              <span
                key={hex}
                title={name}
                className="h-3 w-3 rounded-full border border-black/15"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
