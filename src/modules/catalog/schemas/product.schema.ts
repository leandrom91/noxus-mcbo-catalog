import { z } from "zod";

export const DEFAULT_CATEGORY_SLUGS = [
  "dresses",
  "skirts",
  "corsets",
  "tops",
  "pants",
  "bodysuits",
  "belts",
  "hosiery",
  "accessories",
] as const;

export const CategorySchema = z
  .string()
  .trim()
  .min(2)
  .max(64)
  .regex(/^[a-z0-9-]+$/, "Invalid category slug");

export const CategoryRecordSchema = z.object({
  id: z.string().min(1),
  slug: CategorySchema,
  name: z.string().trim().min(2).max(100),
  displayOrder: z.number().int().min(0),
  productCount: z.number().int().min(0).optional(),
});

export const ProductTagSchema = z.enum(["new", "featured"]);

export const SortOptionSchema = z.enum(["featured", "price_asc", "price_desc"]);

export const ProductSlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9-]+$/, "Invalid product slug");

export const ProductVariantSchema = z.object({
  id: z.string().min(1),
  sku: z.string().min(1),
  size: z.string().min(1),
  colorName: z.string().min(1).optional(),
  colorHex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  stock: z.number().int().min(0),
});

export const ProductSchema = z.object({
  id: z.string().min(1),
  slug: ProductSlugSchema,
  name: z.string().min(2),
  shortDescription: z.string().min(2),
  description: z.string().min(2),
  priceCents: z.number().int().positive(),
  compareAtPriceCents: z.number().int().positive().optional(),
  category: CategorySchema,
  tags: z.array(ProductTagSchema),
  featured: z.boolean(),
  featuredOrder: z.number().int().min(1),
  images: z.array(z.string().min(1)).min(1),
  material: z.string().min(2).optional(),
  fit: z.string().min(2).optional(),
  variants: z.array(ProductVariantSchema).min(1),
});

export const CatalogFilterSchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.union([CategorySchema, z.literal("all")]).optional(),
  categories: z.array(CategorySchema).optional(),
  sort: SortOptionSchema.optional(),
  inStockOnly: z.boolean().optional(),
});

export type Category = z.infer<typeof CategorySchema>;
export type CategoryRecord = z.infer<typeof CategoryRecordSchema>;
export type ProductTag = z.infer<typeof ProductTagSchema>;
export type SortOption = z.infer<typeof SortOptionSchema>;
export type ProductVariant = z.infer<typeof ProductVariantSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type CatalogFilter = z.infer<typeof CatalogFilterSchema>;

export const CATEGORY_LABELS: Record<string, string> = {
  dresses: "Vestidos",
  skirts: "Faldas",
  corsets: "Corset",
  tops: "Blusas",
  pants: "Pantalones",
  bodysuits: "Body",
  belts: "Cinturones",
  hosiery: "Medias",
  accessories: "Accesorios",
};

export function getCategoryLabel(
  slug: string,
  customMap?: Readonly<Record<string, string>>,
): string {
  return customMap?.[slug] ?? CATEGORY_LABELS[slug] ?? slug;
}

export const TAG_LABELS: Record<ProductTag, string> = {
  new: "Nuevo",
  featured: "Destacado",
};
