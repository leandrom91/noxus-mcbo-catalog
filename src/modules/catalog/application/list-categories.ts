import type { CatalogRepository } from "../domain/catalog-repository";
import type { Category } from "../domain/types";
import { getCatalogRepository } from "../infrastructure/mock-catalog-repository";

export async function listCategories(
  repository: CatalogRepository = getCatalogRepository(),
): Promise<Category[]> {
  return repository.listCategories();
}
