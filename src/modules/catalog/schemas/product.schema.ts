import { z } from "zod";

export const CategorySchema = z.enum(["tees", "hoodies", "pants", "accessories"]);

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
  colorName: z.string().min(1),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  stock: z.number().int().min(0),
});

export const ProductSchema = z.object({
  id: z.string().min(1),
  slug: ProductSlugSchema,
  name: z.string().min(2),
  shortDescription: z.string().min(5),
  description: z.string().min(10),
  priceCents: z.number().int().positive(),
  compareAtPriceCents: z.number().int().positive().optional(),
  category: CategorySchema,
  tags: z.array(ProductTagSchema),
  featured: z.boolean(),
  featuredOrder: z.number().int().min(1),
  images: z.array(z.string().min(1)).min(1),
  material: z.string().min(2),
  fit: z.string().min(2),
  variants: z.array(ProductVariantSchema).min(1),
});

export const CatalogFilterSchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.union([CategorySchema, z.literal("all")]).optional(),
  sort: SortOptionSchema.optional(),
});

export type Category = z.infer<typeof CategorySchema>;
export type ProductTag = z.infer<typeof ProductTagSchema>;
export type SortOption = z.infer<typeof SortOptionSchema>;
export type ProductVariant = z.infer<typeof ProductVariantSchema>;
export type Product = z.infer<typeof ProductSchema>;
export type CatalogFilter = z.infer<typeof CatalogFilterSchema>;

export const CATEGORY_LABELS: Record<Category, string> = {
  tees: "Franelas",
  hoodies: "Hoodies",
  pants: "Pantalones",
  accessories: "Accesorios",
};

export const TAG_LABELS: Record<ProductTag, string> = {
  new: "Nuevo",
  featured: "Destacado",
};
