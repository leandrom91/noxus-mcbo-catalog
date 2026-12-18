"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { formatPrice } from "@/config/brand";
import { stripInternalCodeFromText } from "@/modules/catalog/domain/format-public-text";
import type { Product } from "@/modules/catalog/domain/types";
import { TAG_LABELS, getCategoryLabel } from "@/modules/catalog/schemas/product.schema";
import { Badge } from "@/components/ui/Badge";
import { VariantPurchaseBox } from "./VariantPurchaseBox";

export interface ProductModalProps {
  product: Product | null;
  categoryLabelMap?: Readonly<Record<string, string>>;
  onClose: () => void;
}

export function ProductModal({ product, categoryLabelMap, onClose }: ProductModalProps) {
  useEffect(() => {
    if (!product) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const primaryImage = product.images[0] ?? "/images/products/category-accessories.svg";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Vista rápida de ${product.name}`}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-[var(--bg-surface)] shadow-2xl sm:rounded-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista rápida"
          className="absolute top-3 right-3 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-subtle)]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2">
          <div className="relative aspect-[4/5] w-full bg-[var(--bg-subtle)]">
            <Image
              src={primaryImage}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col justify-between p-5 sm:p-6">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="neutral">
                  {getCategoryLabel(product.category, categoryLabelMap)}
                </Badge>
                {product.tags.map((tag) => (
                  <Badge key={tag} variant={tag === "featured" ? "accent" : "dark"}>
                    {TAG_LABELS[tag]}
                  </Badge>
                ))}
              </div>

              <h2 className="mt-3 font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
                {product.name}
              </h2>

              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-xl font-bold tabular-nums text-[var(--text-primary)]">
                  {formatPrice(product.priceCents)}
                </span>
                {product.compareAtPriceCents ? (
                  <span className="text-sm tabular-nums text-[var(--text-secondary)] line-through">
                    {formatPrice(product.compareAtPriceCents)}
                  </span>
                ) : null}
              </div>

              <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                Precio en bolívares según tasa BCV Euro.
              </p>

              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                {stripInternalCodeFromText(product.shortDescription)}
              </p>

              <div className="mt-5">
                <VariantPurchaseBox key={product.id} product={product} onAdded={onClose} />
              </div>
            </div>

            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
              <Link
                href={`/products/${product.slug}`}
                onClick={onClose}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] underline-offset-4 hover:underline"
              >
                Ver ficha completa y especificaciones
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
