import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { MediaStorage } from "../domain/media-storage";

class LocalMediaStorage implements MediaStorage {
  async uploadImage(buffer: Buffer, extension: string): Promise<string> {
    const uploadsDir = path.join(process.cwd(), "public", "images", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    const filename = `${crypto.randomUUID()}.${extension}`;
    const targetPath = path.join(uploadsDir, filename);
    await fs.writeFile(targetPath, buffer);

    return `/images/uploads/${filename}`;
  }
}

function stripWrappingQuotes(raw: string | undefined): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function describeKeyType(key: string): string {
  if (key.startsWith("sb_secret_")) return "sb_secret";
  if (key.startsWith("sb_publishable_")) return "sb_publishable";

  const parts = key.split(".");
  if (parts.length === 3 && parts[1]) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
        role?: string;
        ref?: string;
      };
      return `jwt(role=${payload.role ?? "unknown"},ref=${payload.ref ?? "unknown"})`;
    } catch {
      return "jwt(malformed)";
    }
  }

  return "unknown";
}

class SupabaseMediaStorage implements MediaStorage {
  private readonly baseUrl: string;
  private readonly serviceKey: string;
  private readonly bucket: string;

  constructor(baseUrl: string, serviceKey: string, bucket: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.serviceKey = serviceKey;
    this.bucket = bucket;
  }

  async uploadImage(buffer: Buffer, extension: string, mimeType: string): Promise<string> {
    const filename = `${crypto.randomUUID()}.${extension}`;
    const uploadEndpoint = `${this.baseUrl}/storage/v1/object/${this.bucket}/${filename}`;
    const headers: Record<string, string> = {
      apikey: this.serviceKey,
      "Content-Type": mimeType,
      "x-upsert": "false",
    };

    // Legacy JWT service_role keys require Bearer auth; opaque sb_secret_ keys authenticate via apikey
    if (!this.serviceKey.startsWith("sb_secret_")) {
      headers.Authorization = `Bearer ${this.serviceKey}`;
    }

    const response = await fetch(uploadEndpoint, {
      method: "POST",
      headers,
      body: new Uint8Array(buffer),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let host = "invalid-url";
      try {
        host = new URL(this.baseUrl).host;
      } catch {
        // Keep fallback host label
      }
      throw new Error(
        `Supabase Storage upload failed (${response.status}) [host=${host} bucket=${this.bucket} keyType=${describeKeyType(this.serviceKey)}]: ${errorText}`,
      );
    }

    return `${this.baseUrl}/storage/v1/object/public/${this.bucket}/${filename}`;
  }
}

export function getMediaStorage(): MediaStorage {
  const supabaseUrl =
    stripWrappingQuotes(process.env.SUPABASE_URL) ||
    stripWrappingQuotes(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceKey =
    stripWrappingQuotes(process.env.SUPABASE_SERVICE_ROLE_KEY) ||
    stripWrappingQuotes(process.env.SUPABASE_SECRET_KEY);
  const bucket = stripWrappingQuotes(process.env.SUPABASE_STORAGE_BUCKET) || "product-images";

  if (supabaseUrl && serviceKey) {
    return new SupabaseMediaStorage(supabaseUrl, serviceKey, bucket);
  }

  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    throw new Error(
      "Supabase Storage is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY)",
    );
  }

  return new LocalMediaStorage();
}
