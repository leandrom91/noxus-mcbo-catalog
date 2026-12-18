"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface AdminLoginFormProps {
  databaseReady: boolean;
  isDevelopment: boolean;
  dashboardPath: string;
  storefrontUrl: string;
}

export function AdminLoginForm({
  databaseReady,
  isDevelopment,
  dashboardPath,
  storefrontUrl,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error ?? "No se pudo iniciar sesión");
        setSubmitting(false);
        return;
      }

      router.push(dashboardPath);
      router.refresh();
    } catch {
      setError("Error de red al conectar con el servidor");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl shadow-black/60 sm:p-8">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
          <div className="flex items-center gap-3">
            <Image
              src="/images/brand/noxus-logo.png"
              alt="NOXUS store"
              width={108}
              height={36}
              className="h-7 w-auto object-contain"
            />
            <Badge variant="accent">Admin</Badge>
          </div>
          <ShieldCheck className="h-5 w-5 text-[var(--brand-primary)]" />
        </div>

        <h1 className="mt-5 font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
          Acceso Administrativo
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          Ingresa tus credenciales autorizadas para gestionar el catálogo.
        </p>

        {!databaseReady ? (
          isDevelopment ? (
            <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <p className="font-semibold">Base de datos no conectada todavía</p>
              <p className="mt-1 text-amber-200/85">
                Configura <code className="font-mono">DATABASE_URL</code> en{" "}
                <code className="font-mono">.env.local</code> y ejecuta{" "}
                <code className="font-mono">npm run db:seed</code> antes de iniciar sesión.
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs text-[var(--text-secondary)]">
              El acceso administrativo no está disponible temporalmente.
            </div>
          )
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
            >
              Correo electrónico
            </label>
            <Input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@noxusmcbo.com"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]"
            >
              Contraseña
            </label>
            <Input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
            />
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300"
            >
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={submitting || !databaseReady}
          >
            <Lock className="h-4 w-4" />
            {submitting ? "Verificando..." : "Entrar al panel"}
          </Button>
        </form>

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
          {storefrontUrl.startsWith("http") ? (
            <a
              href={storefrontUrl}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al catálogo público
            </a>
          ) : (
            <Link
              href={storefrontUrl}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al catálogo público
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
