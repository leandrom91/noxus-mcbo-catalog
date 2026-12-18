import { NextResponse } from "next/server";
import {
  buildCorsHeaders,
  isAllowedOrigin,
  validateAdminMutationRequest,
} from "@/lib/security/cors-csrf";
import { hashIp } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  ADMIN_SESSION_COOKIE,
  bumpUserSessionVersion,
  getAuthenticatedAdmin,
} from "@/lib/security/session";
import { recordAdminAuditLog } from "@/modules/catalog/infrastructure/postgres-catalog-repository";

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

  const admin = await getAuthenticatedAdmin();
  if (admin) {
    const guard = validateAdminMutationRequest(request, admin.sessionId);
    if (!guard.ok) {
      return NextResponse.json({ error: guard.message }, { status: guard.status, headers: corsHeaders });
    }

    try {
      await bumpUserSessionVersion(admin.userId);
      await recordAdminAuditLog({
        actorUserId: admin.userId,
        action: "auth.logout",
        entityType: "user",
        entityId: admin.userId,
        ipHash: hashIp(getClientIp(request)),
      });
    } catch {
      // Cookie clearing must still succeed even if audit logging or revocation fails transiently
    }
  }

  const response = NextResponse.json({ ok: true }, { status: 200, headers: corsHeaders });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
