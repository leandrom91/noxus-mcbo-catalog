"use client";

import { Check, Search, SlidersHorizontal, X } from "lucide-react";
import type { Category, SortOption } from "@/modules/catalog/domain/types";
import { CATEGORY_LABELS } from "@/modules/catalog/schemas/product.schema";
import { Input } from "@/components/ui/Input";

export type CategoryFilterValue = Category | "all";

export interface FilterBarProps {
  categories: readonly Category[];
  categoryCounts: Record<CategoryFilterValue, number>;
  selectedCategory: CategoryFilterValue;
  onCategoryChange: (category: CategoryFilterValue) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  inStockOnly: boolean;
  onInStockOnlyChange: (value: boolean) => void;
  resultCount: number;
}

const SORT_LABELS: Record<SortOption, string> = {
  featured: "Destacados",
  price_asc: "Menor precio",
  price_desc: "Mayor precio",
};

export function FilterBar({
  categories,
  categoryCounts,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  inStockOnly,
  onInStockOnlyChange,
  resultCount,
}: FilterBarProps) {
  const allCategories: readonly CategoryFilterValue[] = ["all", ...categories];

  return (
    <section aria-label="Filtros del catálogo" className="space-y-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <Input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar prenda, talla o código (ej. V001)..."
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

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <button
            type="button"
            onClick={() => onInStockOnlyChange(!inStockOnly)}
            aria-pressed={inStockOnly}
            className={[
              "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors",
              "focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]",
              inStockOnly
                ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[#F2F2F2]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--text-primary)]",
            ].join(" ")}
          >
            {inStockOnly ? <Check className="h-3.5 w-3.5" /> : null}
            Solo disponibles
          </button>

          <label className="relative inline-flex items-center">
            <SlidersHorizontal
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <select
              value={sortBy}
              onChange={(event) => onSortChange(event.target.value as SortOption)}
              aria-label="Ordenar productos"
              className="h-10 cursor-pointer appearance-none rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] pr-7 pl-8 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
            >
              {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
                <option key={option} value={option}>
                  {SORT_LABELS[option]}
                </option>
              ))}
            </select>
          </label>

          <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
            {resultCount} {resultCount === 1 ? "pieza" : "piezas"}
          </span>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Categorías"
        className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {allCategories.map((category) => {
          const active = selectedCategory === category;
          const label = category === "all" ? "Todas" : CATEGORY_LABELS[category];
          const count = categoryCounts[category] ?? 0;

          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(category)}
              className={[
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]",
                active
                  ? "bg-[var(--brand-primary)] text-[#F2F2F2] shadow-xs"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              <span>{label}</span>
              <span
                className={[
                  "text-[10px] tabular-nums",
                  active ? "text-zinc-300" : "text-[var(--text-secondary)]/70",
                ].join(" ")}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
