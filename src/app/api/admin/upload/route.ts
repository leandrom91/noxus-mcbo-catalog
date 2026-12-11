import { NextResponse } from "next/server";
import { buildCorsHeaders, validateAdminMutationRequest } from "@/lib/security/cors-csrf";
import { hashIp } from "@/lib/security/crypto";
import { validateImageBuffer } from "@/lib/security/image-validator";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAuthenticatedAdmin } from "@/lib/security/session";
import { recordAdminAuditLog } from "@/modules/catalog/infrastructure/postgres-catalog-repository";
import { getMediaStorage } from "@/modules/media/infrastructure/media-storage-factory";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function POST(request: Request) {
  const corsHeaders = buildCorsHeaders(request);

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401, headers: corsHeaders });
  }

  const guard = validateAdminMutationRequest(request, admin.sessionId);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status, headers: corsHeaders });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Formato multipart inválido" },
      { status: 400, headers: corsHeaders },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Debes adjuntar un archivo de imagen" },
      { status: 400, headers: corsHeaders },
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const validation = validateImageBuffer(buffer);

  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400, headers: corsHeaders });
  }

  const url = await getMediaStorage().uploadImage(
    buffer,
    validation.extension,
    validation.mimeType,
  );

  await recordAdminAuditLog({
    actorUserId: admin.userId,
    action: "media.upload",
    entityType: "media",
    entityId: url,
    diff: { mimeType: validation.mimeType, bytes: buffer.length },
    ipHash: hashIp(getClientIp(request)),
  });

  return NextResponse.json({ url }, { status: 201, headers: corsHeaders });
}
