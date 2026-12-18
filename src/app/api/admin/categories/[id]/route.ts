import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildCorsHeaders, validateAdminMutationRequest } from "@/lib/security/cors-csrf";
import { hashIp } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAuthenticatedAdmin } from "@/lib/security/session";
import {
  CategoryConflictError,
  deleteAdminCategory,
  updateAdminCategory,
} from "@/modules/catalog/infrastructure/postgres-catalog-repository";
import { AdminUpdateCategorySchema } from "@/modules/catalog/schemas/admin-product.schema";

const UuidParamSchema = z.string().uuid("ID de categoría inválido");

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function PATCH(request: Request, context: RouteContext) {
  const corsHeaders = buildCorsHeaders(request);

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401, headers: corsHeaders });
  }

  const guard = validateAdminMutationRequest(request, admin.sessionId);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status, headers: corsHeaders });
  }

  const { id } = await context.params;
  const parsedId = UuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400, headers: corsHeaders });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400, headers: corsHeaders });
  }

  const parsed = AdminUpdateCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400, headers: corsHeaders },
    );
  }

  try {
    const category = await updateAdminCategory(
      parsedId.data,
      parsed.data,
      admin.userId,
      hashIp(getClientIp(request)),
    );
    if (!category) {
      return NextResponse.json(
        { error: "Categoría no encontrada" },
        { status: 404, headers: corsHeaders },
      );
    }
    revalidatePath("/");
    return NextResponse.json({ category }, { status: 200, headers: corsHeaders });
  } catch (err) {
    if (err instanceof CategoryConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409, headers: corsHeaders });
    }
    throw err;
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const corsHeaders = buildCorsHeaders(request);

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401, headers: corsHeaders });
  }
  if (admin.role !== "admin") {
    return NextResponse.json(
      { error: "Solo los administradores pueden eliminar registros" },
      { status: 403, headers: corsHeaders },
    );
  }

  const guard = validateAdminMutationRequest(request, admin.sessionId);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status, headers: corsHeaders });
  }

  const { id } = await context.params;
  const parsedId = UuidParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400, headers: corsHeaders });
  }

  try {
    const deleted = await deleteAdminCategory(
      parsedId.data,
      admin.userId,
      hashIp(getClientIp(request)),
    );
    if (!deleted) {
      return NextResponse.json(
        { error: "Categoría no encontrada" },
        { status: 404, headers: corsHeaders },
      );
    }
    revalidatePath("/");
    return NextResponse.json({ ok: true }, { status: 200, headers: corsHeaders });
  } catch (err) {
    if (err instanceof CategoryConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409, headers: corsHeaders });
    }
    throw err;
  }
}
