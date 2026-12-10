"use client";

import { Check, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type { Category, SortOption } from "@/modules/catalog/domain/types";
import { CATEGORY_LABELS } from "@/modules/catalog/schemas/product.schema";
import { Input } from "@/components/ui/Input";

export type CategoryCountKey = Category | "all";

export interface FilterBarProps {
  categories: readonly Category[];
  categoryCounts: Record<CategoryCountKey, number>;
  selectedCategories: readonly Category[];
  onToggleCategory: (category: Category) => void;
  onSelectAllCategories: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  inStockOnly: boolean;
  onInStockOnlyChange: (value: boolean) => void;
  onResetFilters: () => void;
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
  selectedCategories,
  onToggleCategory,
  onSelectAllCategories,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  inStockOnly,
  onInStockOnlyChange,
  onResetFilters,
  resultCount,
}: FilterBarProps) {
  const isAllSelected = selectedCategories.length === 0;
  const hasActiveFilters =
    selectedCategories.length > 0 || searchQuery.trim().length > 0 || inStockOnly;

  return (
    <section
      aria-label="Filtros del catálogo"
      className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[#1f1f1f] p-3 sm:p-4"
    >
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
              "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-all duration-200",
              "focus-visible:outline-2 focus-visible:outline-[var(--brand-primary)]",
              inStockOnly
                ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[#F2F2F2]"
                : "border-[var(--border-subtle)] bg-[#343434] text-[var(--text-primary)] hover:border-[var(--text-primary)]",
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
              className="h-10 cursor-pointer appearance-none rounded-lg border border-[var(--border-subtle)] bg-[#343434] pr-7 pl-8 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
            >
              {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
                <option key={option} value={option}>
                  {SORT_LABELS[option]}
                </option>
              ))}
            </select>
          </label>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-transparent px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Limpiar</span>
            </button>
          ) : null}

          <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
            {resultCount} {resultCount === 1 ? "pieza" : "piezas"}
          </span>
        </div>
      </div>

      <div
        role="group"
        aria-label="Categorías (selección múltiple)"
        className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          aria-pressed={isAllSelected}
          onClick={onSelectAllCategories}
          className={[
            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]",
            isAllSelected
              ? "bg-[var(--brand-primary)] text-[#F2F2F2] shadow-xs"
              : "border border-[var(--border-subtle)] bg-[#343434] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]",
          ].join(" ")}
        >
          <span>Todas</span>
          <span
            className={[
              "text-[10px] tabular-nums",
              isAllSelected ? "text-white/80" : "text-[var(--text-secondary)]/80",
            ].join(" ")}
          >
            {categoryCounts.all}
          </span>
        </button>

        {categories.map((category) => {
          const active = selectedCategories.includes(category);
          const count = categoryCounts[category] ?? 0;

          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              onClick={() => onToggleCategory(category)}
              className={[
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]",
                active
                  ? "bg-[var(--brand-primary)] text-[#F2F2F2] shadow-xs"
                  : "border border-[var(--border-subtle)] bg-[#343434] text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              {active ? <Check className="h-3 w-3" /> : null}
              <span>{CATEGORY_LABELS[category]}</span>
              <span
                className={[
                  "text-[10px] tabular-nums",
                  active ? "text-white/80" : "text-[var(--text-secondary)]/80",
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
