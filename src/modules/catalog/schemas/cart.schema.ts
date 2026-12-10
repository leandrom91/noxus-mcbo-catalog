import { z } from "zod";
import { ProductSlugSchema } from "./product.schema";

export const CartItemSchema = z.object({
  productId: z.string().min(1),
  productSlug: ProductSlugSchema,
  productName: z.string().min(1),
  image: z.string().min(1),
  variantId: z.string().min(1),
  sku: z.string().min(1),
  size: z.string().min(1),
  colorName: z.string().min(1).optional(),
  colorHex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
  unitPriceCents: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
  maxStock: z.number().int().min(1).max(999),
});

export const CartStateSchema = z.object({
  version: z.literal(1),
  items: z.array(CartItemSchema),
});

export type CartItem = z.infer<typeof CartItemSchema>;
export type CartState = z.infer<typeof CartStateSchema>;
