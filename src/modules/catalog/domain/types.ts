import type { Product } from "../schemas/product.schema";

export type {
  CatalogFilter,
  Category,
  CategoryRecord,
  Product,
  ProductTag,
  ProductVariant,
  SortOption,
} from "../schemas/product.schema";
export type { CartItem, CartState } from "../schemas/cart.schema";

export interface AdminProductRecord extends Product {
  isActive: boolean;
}
