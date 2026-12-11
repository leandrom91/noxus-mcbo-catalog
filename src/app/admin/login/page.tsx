import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isDatabaseConfigured } from "@/lib/db/pool";
import { getAuthenticatedAdmin } from "@/lib/security/session";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const admin = await getAuthenticatedAdmin();
  if (admin) {
    redirect("/admin");
  }

  return (
    <AdminLoginForm
      databaseReady={isDatabaseConfigured()}
      isDevelopment={process.env.NODE_ENV !== "production"}
    />
  );
}
