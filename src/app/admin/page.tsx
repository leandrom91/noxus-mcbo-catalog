import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getStorefrontUrlForHost, isAdminHost } from "@/lib/routing/hosts";
import { createCsrfToken } from "@/lib/security/crypto";
import { getAuthenticatedAdmin } from "@/lib/security/session";
import {
  listAdminCategories,
  listAdminProducts,
} from "@/modules/catalog/infrastructure/postgres-catalog-repository";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel Administrativo",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const onAdminSubdomain = isAdminHost(host);
  const loginPath = onAdminSubdomain ? "/login" : "/admin/login";

  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect(loginPath);
  }

  const [products, categories] = await Promise.all([
    listAdminProducts(),
    listAdminCategories(),
  ]);
  const csrfToken = createCsrfToken(admin.sessionId);

  return (
    <AdminDashboardClient
      initialProducts={products}
      initialCategories={categories}
      csrfToken={csrfToken}
      loginPath={loginPath}
      storefrontUrl={getStorefrontUrlForHost(host)}
      adminUser={{
        email: admin.email,
        fullName: admin.fullName,
        role: admin.role,
      }}
    />
  );
}
