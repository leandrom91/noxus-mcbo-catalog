import crypto from "node:crypto";

const SCRYPT_KEYLEN = 64;
const DEV_FALLBACK_SECRET = "noxus-mcbo-dev-only-fallback-secret-change-in-production-32bytes";

function getSigningSecret(): string {
  const secret = process.env.AUTH_SIGNING_SECRET?.trim();
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SIGNING_SECRET must be set to at least 32 characters in production");
  }
  return DEV_FALLBACK_SECRET;
}

export function hashPassword(plain: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString("hex");
    crypto.scrypt(plain, salt, SCRYPT_KEYLEN, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(`scrypt$${salt}$${derivedKey.toString("hex")}`);
    });
  });
}

export function verifyPassword(plain: string, stored: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = stored.split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") {
      resolve(false);
      return;
    }

    const salt = parts[1];
    const expectedHex = parts[2];
    if (!salt || !expectedHex) {
      resolve(false);
      return;
    }

    crypto.scrypt(plain, salt, SCRYPT_KEYLEN, (err, derivedKey) => {
      if (err) {
        resolve(false);
        return;
      }
      const expectedBuf = Buffer.from(expectedHex, "hex");
      if (expectedBuf.length !== derivedKey.length) {
        resolve(false);
        return;
      }
      resolve(crypto.timingSafeEqual(expectedBuf, derivedKey));
    });
  });
}

interface SignedEnvelope<T> {
  data: T;
  exp: number;
}

export function signHmacToken<T>(data: T, ttlSeconds: number): string {
  const envelope: SignedEnvelope<T> = {
    data,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const payloadB64 = Buffer.from(JSON.stringify(envelope), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifyHmacToken<T>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const payloadB64 = parts[0];
  const providedSig = parts[1];
  if (!payloadB64 || !providedSig) {
    return null;
  }

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const raw = Buffer.from(payloadB64, "base64url").toString("utf8");
    const envelope = JSON.parse(raw) as SignedEnvelope<T>;
    if (typeof envelope.exp !== "number" || envelope.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return envelope.data;
  } catch {
    return null;
  }
}

export function createCsrfToken(sessionId: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`csrf:${sessionId}`)
    .digest("base64url");
}

export function verifyCsrfToken(token: string, sessionId: string): boolean {
  if (!token || !sessionId) return false;
  const expected = createCsrfToken(sessionId);
  const a = Buffer.from(token, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashIp(ip: string): string {
  return crypto.createHmac("sha256", getSigningSecret()).update(`ip:${ip}`).digest("hex");
}
