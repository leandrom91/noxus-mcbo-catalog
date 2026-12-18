import { NextResponse } from "next/server";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";
import { buildCorsHeaders, isAllowedOrigin } from "@/lib/security/cors-csrf";
import { createCsrfToken, hashIp, verifyPassword } from "@/lib/security/crypto";
import {
  checkPersistentLoginRateLimit,
  getClientIp,
  resetPersistentLoginRateLimit,
} from "@/lib/security/rate-limit";
import {
  ADMIN_SESSION_COOKIE,
  createSignedSessionValue,
  getSessionCookieOptions,
} from "@/lib/security/session";
import { recordAdminAuditLog } from "@/modules/catalog/infrastructure/postgres-catalog-repository";
import { AdminLoginSchema } from "@/modules/catalog/schemas/admin-product.schema";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function POST(request: Request) {
  const corsHeaders = buildCorsHeaders(request);

  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: "Origen no permitido" },
      { status: 403, headers: corsHeaders },
    );
  }

  if (!isDatabaseConfigured()) {
    const message =
      process.env.NODE_ENV === "production"
        ? "Servicio temporalmente no disponible."
        : "Base de datos no configurada. Configura DATABASE_URL en .env.local.";
    return NextResponse.json({ error: message }, { status: 503, headers: corsHeaders });
  }

  const clientIp = getClientIp(request);
  const ipKey = `login:${clientIp}`;
  const rateCheck = await checkPersistentLoginRateLimit(ipKey);

  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Demasiados intentos fallidos. Espera ${rateCheck.retryAfterSeconds}s e intenta de nuevo.`,
      },
      {
        status: 429,
        headers: {
          ...corsHeaders,
          "Retry-After": String(rateCheck.retryAfterSeconds),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload inválido" }, { status: 400, headers: corsHeaders });
  }

  const parsed = AdminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Correo o contraseña con formato inválido" },
      { status: 400, headers: corsHeaders },
    );
  }

  const emailNormalized = parsed.data.email.toLowerCase();

  try {
    const pool = getDbPool();

    const userRes = await pool.query<{
      id: string;
      email: string;
      password_hash: string | null;
      role: string;
      session_version: number;
      is_active: boolean;
    }>(
      `SELECT id, email, password_hash, role::text, session_version, is_active
       FROM users
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [emailNormalized],
    );

    const user = userRes.rows[0];
    const passwordValid =
      user && user.password_hash ? await verifyPassword(parsed.data.password, user.password_hash) : false;

    if (!user || !user.is_active || !passwordValid || (user.role !== "admin" && user.role !== "editor")) {
      return NextResponse.json(
        { error: "Credenciales incorrectas" },
        { status: 401, headers: corsHeaders },
      );
    }

    await resetPersistentLoginRateLimit(ipKey);

    const { token, sessionId } = createSignedSessionValue({
      id: user.id,
      role: user.role,
      sessionVersion: user.session_version,
    });
    const csrfToken = createCsrfToken(sessionId);

    await recordAdminAuditLog({
      actorUserId: user.id,
      action: "auth.login",
      entityType: "user",
      entityId: user.id,
      diff: { email: user.email, role: user.role },
      ipHash: hashIp(clientIp),
    });

    const response = NextResponse.json(
      { ok: true, csrfToken },
      { status: 200, headers: corsHeaders },
    );
    response.cookies.set(ADMIN_SESSION_COOKIE, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("[admin/login] Authentication error:", error);
    return NextResponse.json(
      { error: "No se pudo completar el inicio de sesión. Intenta de nuevo." },
      { status: 500, headers: corsHeaders },
    );
  }
}
