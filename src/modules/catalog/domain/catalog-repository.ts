import type { CatalogFilter, CategoryRecord, Product } from "./types";

export interface CatalogRepository {
  findAll(filters?: CatalogFilter): Promise<Product[]>;
  findBySlug(slug: string): Promise<Product | null>;
  listCategories(): Promise<CategoryRecord[]>;
}
