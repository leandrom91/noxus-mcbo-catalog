import type { CatalogRepository } from "../domain/catalog-repository";
import { filterAndSortProducts } from "../domain/filter-products";
import type { CatalogFilter, CategoryRecord, Product } from "../domain/types";
import {
  CATEGORY_LABELS,
  CatalogFilterSchema,
  DEFAULT_CATEGORY_SLUGS,
  ProductSlugSchema,
} from "../schemas/product.schema";
import { SEED_PRODUCTS } from "./seed-products";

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

  async listCategories(): Promise<CategoryRecord[]> {
    return DEFAULT_CATEGORY_SLUGS.map((slug, idx) => ({
      id: `mock-cat-${slug}`,
      slug,
      name: CATEGORY_LABELS[slug] ?? slug,
      displayOrder: idx + 1,
    }));
  }
}
