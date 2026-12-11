import type { CatalogRepository } from "../domain/catalog-repository";
import type { Product } from "../domain/types";
import { getCatalogRepository } from "../infrastructure/catalog-repository-factory";
import { ProductSlugSchema } from "../schemas/product.schema";

export async function getProductBySlug(
  slug: string,
  repository: CatalogRepository = getCatalogRepository(),
): Promise<Product | null> {
  const parsed = ProductSlugSchema.safeParse(slug);
  if (!parsed.success) {
    return null;
  }
  return repository.findBySlug(parsed.data);
}
