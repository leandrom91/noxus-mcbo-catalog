import type { CatalogRepository } from "../domain/catalog-repository";
import { filterAndSortProducts } from "../domain/filter-products";
import type { CatalogFilter, Category, Product } from "../domain/types";
import {
  CatalogFilterSchema,
  CategorySchema,
  ProductSlugSchema,
} from "../schemas/product.schema";
import { SEED_PRODUCTS } from "./seed-products";

export function isProductInStock(product: Product): boolean {
  return product.variants.some((variant) => variant.stock > 0);
}

export class MockCatalogRepository implements CatalogRepository {
  private readonly products: readonly Product[];

  constructor(products: readonly Product[] = SEED_PRODUCTS) {
    this.products = products;
  }

  async findAll(filters?: CatalogFilter): Promise<Product[]> {
    const parsed = CatalogFilterSchema.safeParse(filters ?? {});
    const safeFilters: CatalogFilter = parsed.success ? parsed.data : {};
    return filterAndSortProducts(this.products, safeFilters);
  }

  async findBySlug(slug: string): Promise<Product | null> {
    const parsed = ProductSlugSchema.safeParse(slug);
    if (!parsed.success) {
      return null;
    }

    const found = this.products.find((product) => product.slug === parsed.data);
    return found ?? null;
  }

  async listCategories(): Promise<Category[]> {
    return [...CategorySchema.options];
  }
}

let defaultRepository: CatalogRepository | null = null;

export function getCatalogRepository(): CatalogRepository {
  if (!defaultRepository) {
    defaultRepository = new MockCatalogRepository();
  }
  return defaultRepository;
}
