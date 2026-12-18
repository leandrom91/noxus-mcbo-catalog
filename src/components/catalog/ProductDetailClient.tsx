"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Layers, Ruler, Tag } from "lucide-react";
import { BRAND_CONFIG, formatPrice } from "@/config/brand";
import { isProductInStock } from "@/modules/catalog/domain/filter-products";
import { stripInternalCodeFromText } from "@/modules/catalog/domain/format-public-text";
import type { Product } from "@/modules/catalog/domain/types";
import { TAG_LABELS, getCategoryLabel } from "@/modules/catalog/schemas/product.schema";
import { Badge } from "@/components/ui/Badge";
import { VariantPurchaseBox } from "./VariantPurchaseBox";

export interface ProductDetailClientProps {
  product: Product;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const inStock = isProductInStock(product);
  const totalStock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
  const primaryImage = product.images[0] ?? "/images/products/category-accessories.svg";
  const primaryVariant = product.variants[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al catálogo
        </Link>
      </nav>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 lg:gap-12">
        <div className="md:col-span-6">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
            <Image
              src={primaryImage}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col justify-center md:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{getCategoryLabel(product.category)}</Badge>
            {!inStock ? (
              <Badge variant="error">Agotado</Badge>
            ) : totalStock === 1 ? (
              <Badge variant="accent">Pieza única</Badge>
            ) : (
              product.tags.map((tag) => (
                <Badge key={tag} variant={tag === "featured" ? "accent" : "dark"}>
                  {TAG_LABELS[tag]}
                </Badge>
              ))
            )}
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {formatPrice(product.priceCents)}
            </span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {BRAND_CONFIG.currency}
            </span>
            {product.compareAtPriceCents ? (
              <span className="text-sm tabular-nums text-[var(--text-secondary)] line-through">
                {formatPrice(product.compareAtPriceCents)}
              </span>
            ) : null}
          </div>

          <p className="mt-1.5 text-xs font-medium text-[var(--text-secondary)]">
            Precio en bolívares según tasa BCV Euro.
          </p>

          <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {stripInternalCodeFromText(product.description)}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-start gap-2.5">
              <Tag className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-accent)]" />
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Categoría
                </dt>
                <dd className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">
                  {getCategoryLabel(product.category)}
                </dd>
              </div>
            </div>

            {product.material ? (
              <div className="flex items-start gap-2.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-accent)]" />
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                    Material
                  </dt>
                  <dd className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">
                    {product.material}
                  </dd>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <Ruler className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-accent)]" />
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                    {product.fit ? "Fit / Corte" : "Talla"}
                  </dt>
                  <dd className="mt-0.5 text-xs font-semibold text-[var(--text-primary)]">
                    {product.fit ?? primaryVariant?.size ?? "Unitalla"}
                  </dd>
                </div>
              </div>
            )}
          </dl>

          <div className="mt-6">
            <VariantPurchaseBox product={product} showDirectWhatsapp />
          </div>
        </div>
      </div>
    </div>
  );
}
