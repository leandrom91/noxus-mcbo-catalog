import crypto from "node:crypto";
import { getDbPool } from "@/lib/db/pool";
import type { CatalogRepository } from "../domain/catalog-repository";
import { filterAndSortProducts } from "../domain/filter-products";
import type {
  AdminProductRecord,
  CatalogFilter,
  CategoryRecord,
  Product,
  ProductVariant,
} from "../domain/types";
import type {
  AdminCreateCategoryInput,
  AdminCreateProductInput,
  AdminUpdateCategoryInput,
  AdminUpdateProductInput,
} from "../schemas/admin-product.schema";
import {
  CatalogFilterSchema,
  CategoryRecordSchema,
  CategorySchema,
  ProductSchema,
  ProductSlugSchema,
  ProductTagSchema,
  getCategoryLabel,
} from "../schemas/product.schema";

export class CategoryConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CategoryConflictError";
  }
}

interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  price_cents: number;
  compare_at_price_cents: number | null;
  category_slug: string;
  tags: string[];
  images: string[];
  is_featured: boolean;
  featured_order: number;
  is_active: boolean;
  material: string | null;
  fit: string | null;
  variants: Array<{
    id: string;
    sku: string;
    size: string;
    color_name: string | null;
    color_hex: string | null;
    stock: number;
  }>;
}

interface DbCategoryRow {
  id: string;
  slug: string;
  name: string;
  display_order: number;
  product_count?: string | number;
}

function mapDbRowToProduct(row: DbProductRow): AdminProductRecord {
  const categoryParsed = CategorySchema.parse(row.category_slug);
  const tagsParsed = row.tags
    .map((tag) => ProductTagSchema.safeParse(tag))
    .filter((res) => res.success)
    .map((res) => res.data);

  const variants: ProductVariant[] = row.variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    size: v.size,
    ...(v.color_name ? { colorName: v.color_name } : {}),
    ...(v.color_hex ? { colorHex: v.color_hex } : {}),
    stock: Number(v.stock),
  }));

  const parsedProduct = ProductSchema.parse({
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortDescription: row.short_description,
    description: row.description,
    priceCents: Number(row.price_cents),
    ...(row.compare_at_price_cents
      ? { compareAtPriceCents: Number(row.compare_at_price_cents) }
      : {}),
    category: categoryParsed,
    tags: tagsParsed,
    featured: Boolean(row.is_featured),
    featuredOrder: Math.max(1, Number(row.featured_order) || 1),
    images: row.images.length > 0 ? row.images : ["/images/products/category-accessories.svg"],
    ...(row.material ? { material: row.material } : {}),
    ...(row.fit ? { fit: row.fit } : {}),
    variants,
  });

  return {
    ...parsedProduct,
    isActive: Boolean(row.is_active),
  };
}

function mapDbRowToCategory(row: DbCategoryRow): CategoryRecord {
  return CategoryRecordSchema.parse({
    id: row.id,
    slug: row.slug,
    name: row.name,
    displayOrder: Number(row.display_order) || 0,
    ...(row.product_count !== undefined ? { productCount: Number(row.product_count) } : {}),
  });
}

const BASE_PRODUCT_SELECT = `
  SELECT
    p.id,
    p.slug,
    p.name,
    p.short_description,
    p.description,
    p.price_cents,
    p.compare_at_price_cents,
    c.slug AS category_slug,
    p.tags,
    p.images,
    p.is_featured,
    p.featured_order,
    p.is_active,
    p.material,
    p.fit,
    COALESCE(
      json_agg(
        json_build_object(
          'id', pv.id,
          'sku', pv.sku,
          'size', pv.size,
          'color_name', pv.color_name,
          'color_hex', pv.color_hex,
          'stock', pv.stock
        )
        ORDER BY pv.created_at ASC
      ) FILTER (WHERE pv.id IS NOT NULL),
      '[]'::json
    ) AS variants
  FROM products p
  INNER JOIN categories c ON c.id = p.category_id
  LEFT JOIN product_variants pv ON pv.product_id = p.id
`;

export class PostgresCatalogRepository implements CatalogRepository {
  async findAll(filters?: CatalogFilter): Promise<Product[]> {
    const pool = getDbPool();
    const result = await pool.query<DbProductRow>(
      `${BASE_PRODUCT_SELECT}
       WHERE p.is_active = TRUE
       GROUP BY p.id, c.slug
       ORDER BY p.is_featured DESC, p.featured_order ASC, p.created_at ASC`,
    );

    const products = result.rows
      .filter((row) => row.variants.length > 0)
      .map((row) => mapDbRowToProduct(row));

    const parsed = CatalogFilterSchema.safeParse(filters ?? {});
    const safeFilters = parsed.success ? parsed.data : {};
    return filterAndSortProducts(products, safeFilters);
  }

  async findBySlug(slug: string): Promise<Product | null> {
    const parsed = ProductSlugSchema.safeParse(slug);
    if (!parsed.success) {
      return null;
    }

    const pool = getDbPool();
    const result = await pool.query<DbProductRow>(
      `${BASE_PRODUCT_SELECT}
       WHERE p.slug = $1 AND p.is_active = TRUE
       GROUP BY p.id, c.slug
       LIMIT 1`,
      [parsed.data],
    );

    const row = result.rows[0];
    if (!row || row.variants.length === 0) {
      return null;
    }

    return mapDbRowToProduct(row);
  }

  async listCategories(): Promise<CategoryRecord[]> {
    const pool = getDbPool();
    const result = await pool.query<DbCategoryRow>(
      `SELECT id, slug, name, display_order
       FROM categories
       ORDER BY display_order ASC, name ASC`,
    );

    return result.rows.map(mapDbRowToCategory);
  }
}

function slugifyText(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function slugifyProductName(sku: string, name: string): string {
  const cleanName = slugifyText(name);
  const cleanSku = slugifyText(sku);
  return `${cleanSku}-${cleanName || crypto.randomUUID().slice(0, 8)}`;
}

export async function recordAdminAuditLog(params: {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  diff?: Record<string, unknown>;
  ipHash?: string;
}): Promise<void> {
  const pool = getDbPool();
  await pool.query(
    `INSERT INTO admin_audit_logs (actor_user_id, action, entity_type, entity_id, diff_json, ip_hash)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
    [
      params.actorUserId,
      params.action,
      params.entityType,
      params.entityId,
      JSON.stringify(params.diff ?? {}),
      params.ipHash ?? null,
    ],
  );
}

export async function listAdminProducts(): Promise<AdminProductRecord[]> {
  const pool = getDbPool();
  const result = await pool.query<DbProductRow>(
    `${BASE_PRODUCT_SELECT}
     GROUP BY p.id, c.slug
     ORDER BY p.is_active DESC, p.featured_order ASC, p.created_at DESC`,
  );

  return result.rows.filter((row) => row.variants.length > 0).map(mapDbRowToProduct);
}

export async function createAdminProduct(
  input: AdminCreateProductInput,
  actorUserId: string,
  ipHash: string,
): Promise<AdminProductRecord> {
  const pool = getDbPool();
  const client = await pool.connect();
  let committed = false;

  try {
    await client.query("BEGIN");

    const catRes = await client.query<{ id: string; name: string }>(
      `SELECT id, name FROM categories WHERE slug = $1 LIMIT 1`,
      [input.category],
    );
    const categoryRow = catRes.rows[0];
    if (!categoryRow) {
      throw new Error(`Category ${input.category} not found`);
    }

    const baseSlug = slugifyProductName(input.sku, input.name);
    const slugCheck = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM products WHERE slug = $1`,
      [baseSlug],
    );
    const slug =
      Number(slugCheck.rows[0]?.count ?? "0") > 0
        ? `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`
        : baseSlug;

    const orderRes = await client.query<{ next_order: number }>(
      `SELECT COALESCE(MAX(featured_order), 0) + 1 AS next_order FROM products`,
    );
    const featuredOrder = Number(orderRes.rows[0]?.next_order ?? 1);

    const catLabel = categoryRow.name || getCategoryLabel(input.category);
    const shortDesc =
      input.shortDescription && input.shortDescription.length >= 2
        ? input.shortDescription
        : `${catLabel} · Talla ${input.size} · Código ${input.sku}`;
    const fullDesc =
      input.description && input.description.length >= 2
        ? input.description
        : `${input.name}. Categoría: ${catLabel}. Talla: ${input.size}. Código de referencia: ${input.sku}.`;

    const tags = input.featured ? ["featured"] : [];

    const prodRes = await client.query<{ id: string }>(
      `INSERT INTO products (
         category_id, slug, name, short_description, description,
         price_cents, tags, images, is_featured, featured_order, is_active
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
       RETURNING id`,
      [
        categoryRow.id,
        slug,
        input.name,
        shortDesc,
        fullDesc,
        input.priceCents,
        tags,
        [input.image],
        input.featured,
        featuredOrder,
      ],
    );

    const productId = prodRes.rows[0]?.id;
    if (!productId) {
      throw new Error("Failed to create product");
    }

    await client.query(
      `INSERT INTO product_variants (product_id, sku, size, stock)
       VALUES ($1, $2, $3, $4)`,
      [productId, input.sku, input.size, input.stock],
    );

    await client.query(
      `INSERT INTO admin_audit_logs (actor_user_id, action, entity_type, entity_id, diff_json, ip_hash)
       VALUES ($1, 'product.create', 'product', $2, $3::jsonb, $4)`,
      [actorUserId, productId, JSON.stringify(input), ipHash],
    );

    await client.query("COMMIT");
    committed = true;

    const loaded = await client.query<DbProductRow>(
      `${BASE_PRODUCT_SELECT}
       WHERE p.id = $1
       GROUP BY p.id, c.slug
       LIMIT 1`,
      [productId],
    );

    const createdRow = loaded.rows[0];
    if (!createdRow) {
      throw new Error("Created product could not be reloaded");
    }

    return mapDbRowToProduct(createdRow);
  } catch (err) {
    if (!committed) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback failure on an already-closed connection
      }
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function updateAdminProduct(
  productId: string,
  input: AdminUpdateProductInput,
  actorUserId: string,
  ipHash: string,
): Promise<AdminProductRecord | null> {
  const pool = getDbPool();
  const client = await pool.connect();
  let committed = false;

  try {
    await client.query("BEGIN");

    const existingRes = await client.query<{ id: string; slug: string }>(
      `SELECT id, slug FROM products WHERE id = $1 LIMIT 1`,
      [productId],
    );
    if (!existingRes.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    let categoryId: string | undefined;
    if (input.category) {
      const catRes = await client.query<{ id: string }>(
        `SELECT id FROM categories WHERE slug = $1 LIMIT 1`,
        [input.category],
      );
      categoryId = catRes.rows[0]?.id;
      if (!categoryId) {
        throw new Error(`Category ${input.category} not found`);
      }
    }

    await client.query(
      `UPDATE products
       SET
         name = COALESCE($2, name),
         category_id = COALESCE($3, category_id),
         short_description = COALESCE($4, short_description),
         description = COALESCE($5, description),
         price_cents = COALESCE($6, price_cents),
         images = COALESCE($7, images),
         is_featured = COALESCE($8, is_featured),
         is_active = COALESCE($9, is_active),
         updated_at = NOW()
       WHERE id = $1`,
      [
        productId,
        input.name ?? null,
        categoryId ?? null,
        input.shortDescription ?? null,
        input.description ?? null,
        input.priceCents ?? null,
        input.image ? [input.image] : null,
        input.featured ?? null,
        input.isActive ?? null,
      ],
    );

    const hasVariantUpdate =
      input.sku !== undefined ||
      input.size !== undefined ||
      input.stock !== undefined ||
      input.stockDelta !== undefined;

    if (hasVariantUpdate) {
      let targetVariantId = input.variantId;
      if (!targetVariantId) {
        const vRes = await client.query<{ id: string }>(
          `SELECT id FROM product_variants WHERE product_id = $1 ORDER BY created_at ASC LIMIT 1`,
          [productId],
        );
        targetVariantId = vRes.rows[0]?.id;
      }

      if (targetVariantId) {
        if (input.stockDelta !== undefined) {
          await client.query(
            `UPDATE product_variants
             SET stock = GREATEST(0, stock + $2), updated_at = NOW()
             WHERE id = $1 AND product_id = $3`,
            [targetVariantId, input.stockDelta, productId],
          );
        } else {
          await client.query(
            `UPDATE product_variants
             SET
               sku = COALESCE($2, sku),
               size = COALESCE($3, size),
               stock = COALESCE($4, stock),
               updated_at = NOW()
             WHERE id = $1 AND product_id = $5`,
            [
              targetVariantId,
              input.sku ?? null,
              input.size ?? null,
              input.stock ?? null,
              productId,
            ],
          );
        }
      }
    }

    await client.query(
      `INSERT INTO admin_audit_logs (actor_user_id, action, entity_type, entity_id, diff_json, ip_hash)
       VALUES ($1, 'product.update', 'product', $2, $3::jsonb, $4)`,
      [actorUserId, productId, JSON.stringify(input), ipHash],
    );

    await client.query("COMMIT");
    committed = true;

    const loaded = await client.query<DbProductRow>(
      `${BASE_PRODUCT_SELECT}
       WHERE p.id = $1
       GROUP BY p.id, c.slug
       LIMIT 1`,
      [productId],
    );

    const row = loaded.rows[0];
    return row ? mapDbRowToProduct(row) : null;
  } catch (err) {
    if (!committed) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback failure on an already-closed connection
      }
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteAdminProduct(
  productId: string,
  actorUserId: string,
  ipHash: string,
): Promise<{ slug: string } | null> {
  const pool = getDbPool();
  const client = await pool.connect();
  let committed = false;

  try {
    await client.query("BEGIN");

    const res = await client.query<{ slug: string; name: string }>(
      `DELETE FROM products WHERE id = $1 RETURNING slug, name`,
      [productId],
    );
    const deleted = res.rows[0];
    if (!deleted) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(
      `INSERT INTO admin_audit_logs (actor_user_id, action, entity_type, entity_id, diff_json, ip_hash)
       VALUES ($1, 'product.delete', 'product', $2, $3::jsonb, $4)`,
      [actorUserId, productId, JSON.stringify(deleted), ipHash],
    );

    await client.query("COMMIT");
    committed = true;
    return { slug: deleted.slug };
  } catch (err) {
    if (!committed) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback failure on an already-closed connection
      }
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function listAdminCategories(): Promise<CategoryRecord[]> {
  const pool = getDbPool();
  const result = await pool.query<DbCategoryRow>(
    `SELECT
       c.id,
       c.slug,
       c.name,
       c.display_order,
       COUNT(p.id)::int AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     GROUP BY c.id
     ORDER BY c.display_order ASC, c.name ASC`,
  );

  return result.rows.map(mapDbRowToCategory);
}

export async function createAdminCategory(
  input: AdminCreateCategoryInput,
  actorUserId: string,
  ipHash: string,
): Promise<CategoryRecord> {
  const pool = getDbPool();
  const client = await pool.connect();
  let committed = false;

  try {
    await client.query("BEGIN");

    const rawSlug = input.slug?.trim() || slugifyText(input.name);
    const parsedSlug = CategorySchema.safeParse(rawSlug);
    if (!parsedSlug.success) {
      throw new CategoryConflictError("El slug generado debe tener al menos 2 caracteres alfanuméricos");
    }

    const dupRes = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM categories WHERE slug = $1 OR LOWER(name) = LOWER($2)`,
      [parsedSlug.data, input.name],
    );
    if (Number(dupRes.rows[0]?.count ?? "0") > 0) {
      throw new CategoryConflictError("Ya existe una categoría con ese nombre o slug");
    }

    let displayOrder = input.displayOrder;
    if (displayOrder === undefined) {
      const ordRes = await client.query<{ next_order: number }>(
        `SELECT COALESCE(MAX(display_order), 0) + 1 AS next_order FROM categories`,
      );
      displayOrder = Number(ordRes.rows[0]?.next_order ?? 1);
    }

    const insertRes = await client.query<DbCategoryRow>(
      `INSERT INTO categories (slug, name, display_order)
       VALUES ($1, $2, $3)
       RETURNING id, slug, name, display_order`,
      [parsedSlug.data, input.name, displayOrder],
    );

    const created = insertRes.rows[0];
    if (!created) {
      throw new Error("Failed to create category");
    }

    await client.query(
      `INSERT INTO admin_audit_logs (actor_user_id, action, entity_type, entity_id, diff_json, ip_hash)
       VALUES ($1, 'category.create', 'category', $2, $3::jsonb, $4)`,
      [actorUserId, created.id, JSON.stringify(created), ipHash],
    );

    await client.query("COMMIT");
    committed = true;
    return mapDbRowToCategory({ ...created, product_count: 0 });
  } catch (err) {
    if (!committed) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback failure on an already-closed connection
      }
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function updateAdminCategory(
  categoryId: string,
  input: AdminUpdateCategoryInput,
  actorUserId: string,
  ipHash: string,
): Promise<CategoryRecord | null> {
  const pool = getDbPool();
  const client = await pool.connect();
  let committed = false;

  try {
    await client.query("BEGIN");

    const existingRes = await client.query<DbCategoryRow>(
      `SELECT id, slug, name, display_order FROM categories WHERE id = $1 LIMIT 1`,
      [categoryId],
    );
    if (!existingRes.rows[0]) {
      await client.query("ROLLBACK");
      return null;
    }

    if (input.slug || input.name) {
      const dupRes = await client.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count
         FROM categories
         WHERE id <> $1
           AND (
             ($2::text IS NOT NULL AND slug = $2)
             OR ($3::text IS NOT NULL AND LOWER(name) = LOWER($3))
           )`,
        [categoryId, input.slug ?? null, input.name ?? null],
      );
      if (Number(dupRes.rows[0]?.count ?? "0") > 0) {
        throw new CategoryConflictError("Ya existe otra categoría con ese nombre o slug");
      }
    }

    const updatedRes = await client.query<DbCategoryRow>(
      `UPDATE categories
       SET
         name = COALESCE($2, name),
         slug = COALESCE($3, slug),
         display_order = COALESCE($4, display_order),
         updated_at = NOW()
       WHERE id = $1
       RETURNING id, slug, name, display_order`,
      [categoryId, input.name ?? null, input.slug ?? null, input.displayOrder ?? null],
    );

    const updated = updatedRes.rows[0];
    if (!updated) {
      await client.query("ROLLBACK");
      return null;
    }

    const countRes = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM products WHERE category_id = $1`,
      [categoryId],
    );

    await client.query(
      `INSERT INTO admin_audit_logs (actor_user_id, action, entity_type, entity_id, diff_json, ip_hash)
       VALUES ($1, 'category.update', 'category', $2, $3::jsonb, $4)`,
      [actorUserId, categoryId, JSON.stringify(input), ipHash],
    );

    await client.query("COMMIT");
    committed = true;
    return mapDbRowToCategory({
      ...updated,
      product_count: Number(countRes.rows[0]?.count ?? "0"),
    });
  } catch (err) {
    if (!committed) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback failure on an already-closed connection
      }
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteAdminCategory(
  categoryId: string,
  actorUserId: string,
  ipHash: string,
): Promise<boolean> {
  const pool = getDbPool();
  const client = await pool.connect();
  let committed = false;

  try {
    await client.query("BEGIN");

    const refRes = await client.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM products WHERE category_id = $1`,
      [categoryId],
    );
    const refCount = Number(refRes.rows[0]?.count ?? "0");
    if (refCount > 0) {
      throw new CategoryConflictError(
        `No puedes eliminar esta categoría porque tiene ${refCount} producto(s) asignado(s).`,
      );
    }

    const delRes = await client.query<{ id: string; slug: string; name: string }>(
      `DELETE FROM categories WHERE id = $1 RETURNING id, slug, name`,
      [categoryId],
    );
    const deleted = delRes.rows[0];
    if (!deleted) {
      await client.query("ROLLBACK");
      return false;
    }

    await client.query(
      `INSERT INTO admin_audit_logs (actor_user_id, action, entity_type, entity_id, diff_json, ip_hash)
       VALUES ($1, 'category.delete', 'category', $2, $3::jsonb, $4)`,
      [actorUserId, categoryId, JSON.stringify(deleted), ipHash],
    );

    await client.query("COMMIT");
    committed = true;
    return true;
  } catch (err) {
    if (!committed) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback failure on an already-closed connection
      }
    }
    throw err;
  } finally {
    client.release();
  }
}
