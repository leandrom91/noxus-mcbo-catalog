import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isDatabaseConfigured } from "@/lib/db/pool";
import { getStorefrontUrlForHost, isAdminHost } from "@/lib/routing/hosts";
import { getAuthenticatedAdmin } from "@/lib/security/session";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const onAdminSubdomain = isAdminHost(host);
  const dashboardPath = onAdminSubdomain ? "/" : "/admin";

  const admin = await getAuthenticatedAdmin();
  if (admin) {
    redirect(dashboardPath);
  }

  return (
    <AdminLoginForm
      databaseReady={isDatabaseConfigured()}
      isDevelopment={process.env.NODE_ENV !== "production"}
      dashboardPath={dashboardPath}
      storefrontUrl={getStorefrontUrlForHost(host)}
    />
  );
}
