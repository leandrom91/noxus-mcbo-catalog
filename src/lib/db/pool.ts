import { Pool } from "pg";

declare global {
  var __noxusPgPool: Pool | undefined;
}

function isServerlessRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function getDatabaseConnectionString(): string | undefined {
  const candidates = isServerlessRuntime()
    ? [
        process.env.POSTGRES_URL?.trim(),
        process.env.DATABASE_URL?.trim(),
        process.env.POSTGRES_URL_NON_POOLING?.trim(),
      ]
    : [
        process.env.DATABASE_URL?.trim(),
        process.env.POSTGRES_URL?.trim(),
        process.env.POSTGRES_URL_NON_POOLING?.trim(),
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

function normalizeConnectionString(
  connectionString: string,
  useSsl: boolean,
  isServerless: boolean,
): string {
  try {
    const parsed = new URL(connectionString);
    if (useSsl) {
      // Strip sslmode so pg-connection-string does not override our Pool ssl config with verify-full
      parsed.searchParams.delete("sslmode");
    }
    if (isServerless && parsed.hostname.endsWith(".pooler.supabase.com") && parsed.port === "5432") {
      // Serverless functions should use Supavisor Transaction Mode (6543) to avoid Session Mode caps
      parsed.port = "6543";
    }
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
    const isServerless = isServerlessRuntime();
    const useSsl = shouldUseSsl(connectionString);
    const normalizedUrl = normalizeConnectionString(connectionString, useSsl, isServerless);
    globalThis.__noxusPgPool = new Pool({
      connectionString: normalizedUrl,
      max: isServerless ? 3 : 5,
      idleTimeoutMillis: isServerless ? 5_000 : 15_000,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: isServerless,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
    });
  }

  return globalThis.__noxusPgPool;
}
