import fs from "node:fs";
import path from "node:path";
import { getDbPool, isDatabaseConfigured } from "../src/lib/db/pool";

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

  const schemaPath = path.join(process.cwd(), "docs", "schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf8");
  const pool = getDbPool();

  try {
    console.log("Applying non-destructive schema and RLS policies from docs/schema.sql...");
    await pool.query(schemaSql);
    console.log("Schema and RLS policies applied successfully.");
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Schema migration failed:", err);
  process.exit(1);
});
