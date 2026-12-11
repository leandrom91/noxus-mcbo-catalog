import fs from "node:fs";
import path from "node:path";
import { getDbPool, isDatabaseConfigured } from "../src/lib/db/pool";
import { hashPassword } from "../src/lib/security/crypto";
import { SEED_PRODUCTS } from "../src/modules/catalog/infrastructure/seed-products";
import {
  DEFAULT_CATEGORY_SLUGS,
  getCategoryLabel,
} from "../src/modules/catalog/schemas/product.schema";

function loadEnvLocal(): void {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main(): Promise<void> {
  loadEnvLocal();

  if (!isDatabaseConfigured()) {
    console.error("ERROR: DATABASE_URL is not configured in .env.local or environment.");
    process.exit(1);
  }

  const adminEmail = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase() || "admin@noxusmcbo.com";
  const adminPassword = process.env.ADMIN_SEED_PASSWORD?.trim();
  if (!adminPassword || adminPassword.length < 8) {
    console.error("ERROR: ADMIN_SEED_PASSWORD must be set (min 8 chars) in .env.local.");
    process.exit(1);
  }

  const pool = getDbPool();
  const schemaPath = path.join(process.cwd(), "docs", "schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf8");

  console.log("1/4 Applying docs/schema.sql...");
  await pool.query(schemaSql);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    console.log(`2/4 Upserting ${DEFAULT_CATEGORY_SLUGS.length} categories...`);
    const categoryIdBySlug = new Map<string, string>();
    let displayOrder = 1;
    for (const slug of DEFAULT_CATEGORY_SLUGS) {
      const name = getCategoryLabel(slug);
      const res = await client.query<{ id: string }>(
        `INSERT INTO categories (slug, name, display_order)
         VALUES ($1, $2, $3)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, display_order = EXCLUDED.display_order, updated_at = NOW()
         RETURNING id`,
        [slug, name, displayOrder],
      );
      const id = res.rows[0]?.id;
      if (!id) throw new Error(`Failed to upsert category ${slug}`);
      categoryIdBySlug.set(slug, id);
      displayOrder += 1;
    }

    console.log(`3/4 Upserting ${SEED_PRODUCTS.length} products and variants...`);
    for (const product of SEED_PRODUCTS) {
      const categoryId = categoryIdBySlug.get(product.category);
      if (!categoryId) throw new Error(`Missing category id for ${product.category}`);

      const prodRes = await client.query<{ id: string }>(
        `INSERT INTO products (
           category_id, slug, name, short_description, description,
           price_cents, compare_at_price_cents, material, fit,
           tags, images, is_featured, featured_order, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, TRUE)
         ON CONFLICT (slug) DO UPDATE SET
           category_id = EXCLUDED.category_id,
           name = EXCLUDED.name,
           short_description = EXCLUDED.short_description,
           description = EXCLUDED.description,
           price_cents = EXCLUDED.price_cents,
           compare_at_price_cents = EXCLUDED.compare_at_price_cents,
           tags = EXCLUDED.tags,
           images = EXCLUDED.images,
           is_featured = EXCLUDED.is_featured,
           featured_order = EXCLUDED.featured_order,
           updated_at = NOW()
         RETURNING id`,
        [
          categoryId,
          product.slug,
          product.name,
          product.shortDescription,
          product.description,
          product.priceCents,
          product.compareAtPriceCents ?? null,
          product.material ?? null,
          product.fit ?? null,
          product.tags,
          product.images,
          product.featured,
          product.featuredOrder,
        ],
      );

      const productId = prodRes.rows[0]?.id;
      if (!productId) throw new Error(`Failed to upsert product ${product.slug}`);

      for (const variant of product.variants) {
        await client.query(
          `INSERT INTO product_variants (product_id, sku, size, color_name, color_hex, stock)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT ON CONSTRAINT uq_product_sku_size DO UPDATE SET
             color_name = EXCLUDED.color_name,
             color_hex = EXCLUDED.color_hex,
             stock = EXCLUDED.stock,
             updated_at = NOW()`,
          [
            productId,
            variant.sku,
            variant.size,
            variant.colorName ?? null,
            variant.colorHex ?? null,
            variant.stock,
          ],
        );
      }
    }

    console.log(`4/4 Upserting admin user (${adminEmail})...`);
    const passwordHash = await hashPassword(adminPassword);
    await client.query(
      `INSERT INTO users (email, full_name, password_hash, role, is_active)
       VALUES ($1, 'NOXUS Admin', $2, 'admin', TRUE)
       ON CONFLICT (email) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         role = 'admin',
         is_active = TRUE,
         updated_at = NOW()`,
      [adminEmail, passwordHash],
    );

    await client.query("COMMIT");
    console.log("Seed completed successfully!");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
