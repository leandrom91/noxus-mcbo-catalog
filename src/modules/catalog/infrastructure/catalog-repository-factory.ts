import { isDatabaseConfigured } from "@/lib/db/pool";
import type { CatalogRepository } from "../domain/catalog-repository";
import { MockCatalogRepository } from "./mock-catalog-repository";
import { PostgresCatalogRepository } from "./postgres-catalog-repository";

let mockRepository: CatalogRepository | null = null;
let postgresRepository: CatalogRepository | null = null;

export function getCatalogRepository(): CatalogRepository {
  if (isDatabaseConfigured()) {
    if (!postgresRepository) {
      postgresRepository = new PostgresCatalogRepository();
    }
    return postgresRepository;
  }

  if (!mockRepository) {
    mockRepository = new MockCatalogRepository();
  }
  return mockRepository;
}
