import type { CatalogRepository } from "../domain/catalog-repository";
import type { CatalogFilter, Product } from "../domain/types";
import { getCatalogRepository } from "../infrastructure/catalog-repository-factory";

export async function listProducts(
  filters?: CatalogFilter,
  repository: CatalogRepository = getCatalogRepository(),
): Promise<Product[]> {
  return repository.findAll(filters);
}
