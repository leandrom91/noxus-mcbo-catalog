import { CATEGORY_LABELS } from "../schemas/product.schema";
import type { CatalogFilter, Product } from "./types";

export function filterAndSortProducts(
  products: readonly Product[],
  filters: CatalogFilter = {},
): Product[] {
  const normalizedSearch = filters.search?.toLowerCase().trim() ?? "";
  const category = filters.category;
  const sort = filters.sort ?? "featured";

  const filtered = products.filter((product) => {
    if (category && category !== "all" && product.category !== category) {
      return false;
    }

    if (normalizedSearch.length > 0) {
      const haystack = [
        product.name,
        product.shortDescription,
        product.description,
        product.category,
        CATEGORY_LABELS[product.category],
        product.material,
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(normalizedSearch)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];

  switch (sort) {
    case "price_asc":
      sorted.sort((a, b) => a.priceCents - b.priceCents || a.featuredOrder - b.featuredOrder);
      break;
    case "price_desc":
      sorted.sort((a, b) => b.priceCents - a.priceCents || a.featuredOrder - b.featuredOrder);
      break;
    case "featured":
    default:
      sorted.sort((a, b) => {
        if (a.featured !== b.featured) {
          return a.featured ? -1 : 1;
        }
        return a.featuredOrder - b.featuredOrder;
      });
      break;
  }

  return sorted;
}
