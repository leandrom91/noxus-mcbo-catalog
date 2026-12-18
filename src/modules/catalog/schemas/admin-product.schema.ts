import { z } from "zod";
import { CategorySchema } from "./product.schema";

export const AdminLoginSchema = z.object({
  email: z.string().trim().email("Correo inválido").max(255),
  password: z.string().min(6, "Contraseña inválida").max(200),
});

function isSafeImageUrl(val: string): boolean {
  if (val.startsWith("/")) {
    return (
      !val.startsWith("//") &&
      !val.includes("..") &&
      !val.includes("\\") &&
      val.startsWith("/images/")
    );
  }

  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

const SafeImageUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    isSafeImageUrl,
    "La imagen debe pertenecer a /images/ o a nuestro bucket HTTPS de Supabase",
  );

export const AdminCreateProductSchema = z.object({
  name: z.string().trim().min(2, "Nombre muy corto").max(160),
  category: CategorySchema,
  shortDescription: z.string().trim().max(280).optional(),
  description: z.string().trim().max(2000).optional(),
  priceCents: z.number().int().positive("El precio debe ser mayor a 0").max(10_000_000),
  image: SafeImageUrlSchema,
  sku: z.string().trim().min(1, "Código requerido").max(64),
  size: z.string().trim().min(1, "Talla requerida").max(32),
  stock: z.number().int().min(0).max(9999),
  featured: z.boolean().default(false),
});

export const AdminUpdateProductSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  category: CategorySchema.optional(),
  shortDescription: z.string().trim().min(2).max(280).optional(),
  description: z.string().trim().min(2).max(2000).optional(),
  priceCents: z.number().int().positive().max(10_000_000).optional(),
  image: SafeImageUrlSchema.optional(),
  featured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  variantId: z.string().uuid().optional(),
  sku: z.string().trim().min(1).max(64).optional(),
  size: z.string().trim().min(1).max(32).optional(),
  stock: z.number().int().min(0).max(9999).optional(),
  stockDelta: z.number().int().min(-100).max(100).optional(),
});

export const AdminCreateCategorySchema = z.object({
  name: z.string().trim().min(2, "Nombre de categoría requerido").max(100),
  slug: CategorySchema.optional(),
  displayOrder: z.number().int().min(0).max(9999).optional(),
});

export const AdminUpdateCategorySchema = z.object({
  name: z.string().trim().min(2, "Nombre muy corto").max(100).optional(),
  slug: CategorySchema.optional(),
  displayOrder: z.number().int().min(0).max(9999).optional(),
});

export type AdminCreateProductInput = z.infer<typeof AdminCreateProductSchema>;
export type AdminUpdateProductInput = z.infer<typeof AdminUpdateProductSchema>;
export type AdminCreateCategoryInput = z.infer<typeof AdminCreateCategorySchema>;
export type AdminUpdateCategoryInput = z.infer<typeof AdminUpdateCategorySchema>;
