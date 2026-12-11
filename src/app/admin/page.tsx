import type { Metadata } from "next";
import { redirect } from "next/navigation";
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
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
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
      adminUser={{
        email: admin.email,
        fullName: admin.fullName,
        role: admin.role,
      }}
    />
  );
}
