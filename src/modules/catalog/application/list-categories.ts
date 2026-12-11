import type { CatalogRepository } from "../domain/catalog-repository";
import type { CategoryRecord } from "../domain/types";
import { getCatalogRepository } from "../infrastructure/catalog-repository-factory";

export async function listCategories(
  repository: CatalogRepository = getCatalogRepository(),
): Promise<CategoryRecord[]> {
  return repository.listCategories();
}
