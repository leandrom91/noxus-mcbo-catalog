"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Category, SortOption } from "@/modules/catalog/domain/types";
import { CATEGORY_LABELS } from "@/modules/catalog/schemas/product.schema";
import { Input } from "@/components/ui/Input";

export type CategoryFilterValue = Category | "all";

export interface FilterBarProps {
  categories: readonly Category[];
  selectedCategory: CategoryFilterValue;
  onCategoryChange: (category: CategoryFilterValue) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  resultCount: number;
}

const SORT_LABELS: Record<SortOption, string> = {
  featured: "Destacados",
  price_asc: "Menor precio",
  price_desc: "Mayor precio",
};

export function FilterBar({
  categories,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  resultCount,
}: FilterBarProps) {
  const allCategories: readonly CategoryFilterValue[] = ["all", ...categories];

  return (
    <section aria-label="Filtros del catálogo" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar franelas, hoodies, cargo..."
            aria-label="Buscar productos"
            leadingIcon={<Search className="h-4 w-4" />}
            trailingAction={
              searchQuery.length > 0 ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Limpiar búsqueda"
                  className="cursor-pointer rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : undefined
            }
          />
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            {resultCount} {resultCount === 1 ? "pieza" : "piezas"}
          </span>

          <label className="relative inline-flex items-center">
            <SlidersHorizontal
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <select
              value={sortBy}
              onChange={(event) => onSortChange(event.target.value as SortOption)}
              aria-label="Ordenar productos"
              className="h-10 cursor-pointer appearance-none rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pr-8 pl-8 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
            >
              {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
                <option key={option} value={option}>
                  {SORT_LABELS[option]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Categorías"
        className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {allCategories.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(category)}
              className={[
                "shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]",
                active
                  ? "bg-[var(--brand-primary)] text-white shadow-xs"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              {category === "all" ? "Todas" : CATEGORY_LABELS[category]}
            </button>
          );
        })}
      </div>
    </section>
  );
}
