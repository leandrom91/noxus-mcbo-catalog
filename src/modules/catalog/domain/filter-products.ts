import { getCategoryLabel } from "../schemas/product.schema";
import type { CatalogFilter, Product } from "./types";

export function isProductInStock(product: Product): boolean {
  return product.variants.some((variant) => variant.stock > 0);
}

export function filterAndSortProducts(
  products: readonly Product[],
  filters: CatalogFilter = {},
): Product[] {
  const normalizedSearch = filters.search?.toLowerCase().trim() ?? "";
  const category = filters.category;
  const categories = filters.categories;
  const sort = filters.sort ?? "featured";
  const inStockOnly = filters.inStockOnly ?? false;

  const filtered = products.filter((product) => {
    if (inStockOnly && !product.variants.some((variant) => variant.stock > 0)) {
      return false;
    }

    if (categories && categories.length > 0) {
      if (!categories.includes(product.category)) {
        return false;
      }
    } else if (category && category !== "all" && product.category !== category) {
      return false;
    }

    if (normalizedSearch.length > 0) {
      const skus = product.variants.map((variant) => variant.sku).join(" ");
      const sizes = product.variants.map((variant) => variant.size).join(" ");
      const haystack = [
        product.name,
        product.shortDescription,
        product.description,
        product.category,
        getCategoryLabel(product.category),
        product.material ?? "",
        skus,
        sizes,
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
