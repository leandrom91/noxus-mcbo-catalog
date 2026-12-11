import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import {
  buildCorsHeaders,
  isAllowedOrigin,
  validateAdminMutationRequest,
} from "@/lib/security/cors-csrf";
import { hashIp } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";
import { getAuthenticatedAdmin } from "@/lib/security/session";
import {
  CategoryConflictError,
  createAdminCategory,
  listAdminCategories,
} from "@/modules/catalog/infrastructure/postgres-catalog-repository";
import { AdminCreateCategorySchema } from "@/modules/catalog/schemas/admin-product.schema";

export async function OPTIONS(request: Request) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(request) });
}

export async function GET(request: Request) {
  const corsHeaders = buildCorsHeaders(request);
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Origen no permitido" }, { status: 403, headers: corsHeaders });
  }

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401, headers: corsHeaders });
  }

  const categories = await listAdminCategories();
  return NextResponse.json({ categories }, { status: 200, headers: corsHeaders });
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400, headers: corsHeaders });
  }

  const parsed = AdminCreateCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de categoría inválidos" },
      { status: 400, headers: corsHeaders },
    );
  }

  try {
    const category = await createAdminCategory(
      parsed.data,
      admin.userId,
      hashIp(getClientIp(request)),
    );
    revalidatePath("/");
    return NextResponse.json({ category }, { status: 201, headers: corsHeaders });
  } catch (err) {
    if (err instanceof CategoryConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409, headers: corsHeaders });
    }
    throw err;
  }
}
