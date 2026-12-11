"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Loader2, PackageSearch } from "lucide-react";
import { filterAndSortProducts, isProductInStock } from "@/modules/catalog/domain/filter-products";
import type { Category, CategoryRecord, Product, SortOption } from "@/modules/catalog/domain/types";
import { Button } from "@/components/ui/Button";
import { FilterBar, type CategoryCountKey } from "./FilterBar";
import { ProductCard } from "./ProductCard";
import { ProductModal } from "./ProductModal";

const PAGE_SIZE = 16;

export interface CatalogClientProps {
  initialProducts: readonly Product[];
  categories: readonly CategoryRecord[];
}

export function CatalogClient({ initialProducts, categories }: CatalogClientProps) {
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const categoryLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of categories) {
      map[c.slug] = c.name;
    }
    return map;
  }, [categories]);

  const categoryCounts = useMemo(() => {
    const base = inStockOnly
      ? initialProducts.filter((product) => isProductInStock(product))
      : initialProducts;

    const counts: Record<CategoryCountKey, number> = {
      all: base.length,
    };

    for (const c of categories) {
      counts[c.slug] = 0;
    }

    for (const product of base) {
      counts[product.category] = (counts[product.category] ?? 0) + 1;
    }

    return counts;
  }, [initialProducts, categories, inStockOnly]);

  const visibleCategories = useMemo(
    () => categories.filter((c) => (categoryCounts[c.slug] ?? 0) > 0),
    [categories, categoryCounts],
  );

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(initialProducts, {
        categories: selectedCategories,
        search: searchQuery,
        sort: sortBy,
        inStockOnly,
      }),
    [initialProducts, selectedCategories, searchQuery, sortBy, inStockOnly],
  );

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  );

  const hasMore = visibleProducts.length < filteredProducts.length;

  useEffect(() => {
    if (!hasMore) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(filteredProducts.length, prev + PAGE_SIZE));
        }
      },
      { rootMargin: "260px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, filteredProducts.length]);

  const handleToggleCategory = (category: Category) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category],
    );
    setVisibleCount(PAGE_SIZE);
  };

  const handleSelectAllCategories = () => {
    setSelectedCategories([]);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleSortChange = (sort: SortOption) => {
    setSortBy(sort);
    setVisibleCount(PAGE_SIZE);
  };

  const handleInStockOnlyChange = (value: boolean) => {
    setInStockOnly(value);
    if (value) {
      const inStockSlugs = new Set(
        initialProducts.filter((p) => isProductInStock(p)).map((p) => p.category),
      );
      setSelectedCategories((prev) => prev.filter((slug) => inStockSlugs.has(slug)));
    }
    setVisibleCount(PAGE_SIZE);
  };

  const handleResetFilters = () => {
    setSelectedCategories([]);
    setSearchQuery("");
    setSortBy("featured");
    setInStockOnly(false);
    setVisibleCount(PAGE_SIZE);
  };

  const handleLoadMore = () => {
    setVisibleCount((prev) => Math.min(filteredProducts.length, prev + PAGE_SIZE));
  };

  return (
    <div className="space-y-5">
      <FilterBar
        categories={visibleCategories}
        categoryCounts={categoryCounts}
        selectedCategories={selectedCategories}
        onToggleCategory={handleToggleCategory}
        onSelectAllCategories={handleSelectAllCategories}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        sortBy={sortBy}
        onSortChange={handleSortChange}
        inStockOnly={inStockOnly}
        onInStockOnlyChange={handleInStockOnlyChange}
        onResetFilters={handleResetFilters}
        resultCount={filteredProducts.length}
      />

      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-16 text-center">
          <PackageSearch className="h-10 w-10 text-[var(--text-secondary)]" />
          <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
            No encontramos piezas con ese criterio
          </h3>
          <p className="mt-1 max-w-sm text-sm text-[var(--text-secondary)]">
            Prueba limpiando la búsqueda o desactivando el filtro de disponibilidad.
          </p>
          <Button variant="primary" size="sm" className="mt-5" onClick={handleResetFilters}>
            Mostrar todo el catálogo
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {visibleProducts.map((product) => (
              <div key={product.id} className="flex animate-[fadeIn_240ms_ease-out]">
                <ProductCard
                  product={product}
                  categoryLabelMap={categoryLabelMap}
                  onQuickView={(item) => setQuickViewProduct(item)}
                />
              </div>
            ))}
          </div>

          {hasMore ? (
            <div
              ref={sentinelRef}
              className="flex flex-col items-center justify-center gap-3 py-6 text-center"
            >
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" />
                <span>
                  Mostrando {visibleProducts.length} de {filteredProducts.length} piezas
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={handleLoadMore}>
                Cargar más piezas
              </Button>
            </div>
          ) : filteredProducts.length > PAGE_SIZE ? (
            <div className="flex flex-col items-center justify-center gap-2 border-t border-[var(--border-subtle)] pt-6 text-center sm:flex-row sm:gap-4">
              <p className="text-xs text-[var(--text-secondary)]">
                Has visto las {filteredProducts.length} piezas
              </p>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)]"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                Volver arriba
              </button>
            </div>
          ) : null}
        </>
      )}

      <ProductModal
        product={quickViewProduct}
        categoryLabelMap={categoryLabelMap}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
