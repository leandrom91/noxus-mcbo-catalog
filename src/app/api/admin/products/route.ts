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
  createAdminProduct,
  listAdminProducts,
} from "@/modules/catalog/infrastructure/postgres-catalog-repository";
import { AdminCreateProductSchema } from "@/modules/catalog/schemas/admin-product.schema";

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

  const products = await listAdminProducts();
  return NextResponse.json({ products }, { status: 200, headers: corsHeaders });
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

  const parsed = AdminCreateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos de producto inválidos" },
      { status: 400, headers: corsHeaders },
    );
  }

  const created = await createAdminProduct(
    parsed.data,
    admin.userId,
    hashIp(getClientIp(request)),
  );

  revalidatePath("/");
  revalidatePath(`/products/${created.slug}`);

  return NextResponse.json({ product: created }, { status: 201, headers: corsHeaders });
}
