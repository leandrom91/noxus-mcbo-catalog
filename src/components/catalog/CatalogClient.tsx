"use client";

import { useMemo, useState } from "react";
import { PackageSearch } from "lucide-react";
import { filterAndSortProducts } from "@/modules/catalog/domain/filter-products";
import type { Category, Product, SortOption } from "@/modules/catalog/domain/types";
import { Button } from "@/components/ui/Button";
import { FilterBar, type CategoryFilterValue } from "./FilterBar";
import { ProductCard } from "./ProductCard";
import { ProductModal } from "./ProductModal";

export interface CatalogClientProps {
  initialProducts: readonly Product[];
  categories: readonly Category[];
}

export function CatalogClient({ initialProducts, categories }: CatalogClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterValue>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(initialProducts, {
        category: selectedCategory,
        search: searchQuery,
        sort: sortBy,
      }),
    [initialProducts, selectedCategory, searchQuery, sortBy],
  );

  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setSortBy("featured");
  };

  return (
    <div className="space-y-6">
      <FilterBar
        categories={categories}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortBy={sortBy}
        onSortChange={setSortBy}
        resultCount={filteredProducts.length}
      />

      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-16 text-center">
          <PackageSearch className="h-10 w-10 text-[var(--text-secondary)]" />
          <h3 className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]">
            No encontramos piezas con ese criterio
          </h3>
          <p className="mt-1 max-w-sm text-sm text-[var(--text-secondary)]">
            Prueba limpiando la búsqueda o seleccionando otra categoría del catálogo.
          </p>
          <Button variant="primary" size="sm" className="mt-5" onClick={handleResetFilters}>
            Mostrar todo el catálogo
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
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
