"use client";

import { useMemo, useState } from "react";
import { PackageSearch } from "lucide-react";
import { filterAndSortProducts } from "@/modules/catalog/domain/filter-products";
import { isProductInStock } from "@/modules/catalog/infrastructure/mock-catalog-repository";
import type { Category, Product, SortOption } from "@/modules/catalog/domain/types";
import { Button } from "@/components/ui/Button";
import { FilterBar, type CategoryCountKey } from "./FilterBar";
import { ProductCard } from "./ProductCard";
import { ProductModal } from "./ProductModal";

export interface CatalogClientProps {
  initialProducts: readonly Product[];
  categories: readonly Category[];
}

export function CatalogClient({ initialProducts, categories }: CatalogClientProps) {
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const categoryCounts = useMemo(() => {
    const base = inStockOnly
      ? initialProducts.filter((product) => isProductInStock(product))
      : initialProducts;

    const counts: Record<CategoryCountKey, number> = {
      all: base.length,
      dresses: 0,
      skirts: 0,
      corsets: 0,
      tops: 0,
      pants: 0,
      bodysuits: 0,
      belts: 0,
      hosiery: 0,
      accessories: 0,
    };

    for (const product of base) {
      counts[product.category] += 1;
    }

    return counts;
  }, [initialProducts, inStockOnly]);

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

  const handleToggleCategory = (category: Category) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category],
    );
  };

  const handleSelectAllCategories = () => {
    setSelectedCategories([]);
  };

  const handleResetFilters = () => {
    setSelectedCategories([]);
    setSearchQuery("");
    setSortBy("featured");
    setInStockOnly(false);
  };

  return (
    <div className="space-y-5">
      <FilterBar
        categories={categories}
        categoryCounts={categoryCounts}
        selectedCategories={selectedCategories}
        onToggleCategory={handleToggleCategory}
        onSelectAllCategories={handleSelectAllCategories}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortBy={sortBy}
        onSortChange={setSortBy}
        inStockOnly={inStockOnly}
        onInStockOnlyChange={setInStockOnly}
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
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={(item) => setQuickViewProduct(item)}
            />
          ))}
        </div>
      )}

      <ProductModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
