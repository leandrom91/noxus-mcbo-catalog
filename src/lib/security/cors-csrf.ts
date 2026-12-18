import { verifyCsrfToken } from "./crypto";
import { getAdminApiRateLimiter, getClientIp } from "./rate-limit";

function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      allowed.add(new URL(siteUrl).origin);
    } catch {
      // Ignore malformed env URL
    }
  }

  if (process.env.VERCEL_URL) {
    allowed.add(`https://${process.env.VERCEL_URL}`);
  }

  if (process.env.NODE_ENV !== "production") {
    allowed.add("http://localhost:3000");
    allowed.add("http://127.0.0.1:3000");
  }

  return allowed;
}

export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Same-origin non-fetch or server-initiated requests may omit Origin; check Sec-Fetch-Site if present
    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
      return false;
    }
    return true;
  }

  const allowed = getAllowedOrigins();
  if (allowed.has(origin)) {
    return true;
  }

  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host");
  if (host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

export function buildCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  if (!origin || !isAllowedOrigin(request)) {
    return {
      Vary: "Origin",
    };
  }

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-csrf-token",
    Vary: "Origin",
  };
}

export function validateAdminMutationRequest(
  request: Request,
  sessionId: string,
): { ok: true } | { ok: false; status: number; message: string } {
  if (!isAllowedOrigin(request)) {
    return { ok: false, status: 403, message: "Origen no permitido" };
  }

  const ip = getClientIp(request);
  const rate = getAdminApiRateLimiter().check(`admin:${ip}`);
  if (!rate.allowed) {
    return { ok: false, status: 429, message: "Demasiadas solicitudes. Intenta en unos segundos." };
  }

  const csrfHeader = request.headers.get("x-csrf-token") ?? "";
  if (!verifyCsrfToken(csrfHeader, sessionId)) {
    return { ok: false, status: 403, message: "Firma CSRF inválida o expirada" };
  }

  return { ok: true };
}
