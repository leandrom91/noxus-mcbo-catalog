import { Pool } from "pg";

declare global {
  var __noxusPgPool: Pool | undefined;
}

function getDatabaseConnectionString(): string | undefined {
  const candidates = [
    process.env.DATABASE_URL?.trim(),
    process.env.POSTGRES_URL_NON_POOLING?.trim(),
    process.env.POSTGRES_URL?.trim(),
  ];

  for (const candidate of candidates) {
    if (candidate && (candidate.startsWith("postgres://") || candidate.startsWith("postgresql://"))) {
      return candidate;
    }
  }

  return undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getDatabaseConnectionString());
}

function shouldUseSsl(connectionString: string): boolean {
  if (process.env.DATABASE_SSL === "true") {
    return true;
  }
  return (
    connectionString.includes("supabase.co") ||
    connectionString.includes("supabase.com") ||
    connectionString.includes("neon.tech") ||
    connectionString.includes("sslmode=require")
  );
}

function normalizeConnectionString(connectionString: string, useSsl: boolean): string {
  if (!useSsl) return connectionString;
  try {
    const parsed = new URL(connectionString);
    // Strip sslmode so pg-connection-string does not override our Pool ssl config with verify-full
    parsed.searchParams.delete("sslmode");
    return parsed.toString();
  } catch {
    return connectionString;
  }
}

export function getDbPool(): Pool {
  const connectionString = getDatabaseConnectionString();
  if (!connectionString) {
    throw new Error("Database connection string is not configured");
  }

  if (!globalThis.__noxusPgPool) {
    const useSsl = shouldUseSsl(connectionString);
    const normalizedUrl = normalizeConnectionString(connectionString, useSsl);
    globalThis.__noxusPgPool = new Pool({
      connectionString: normalizedUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
    });
  }

  return globalThis.__noxusPgPool;
}
