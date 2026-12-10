import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-accent)]">
        Error 404
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        Pieza no encontrada
      </h1>
      <p className="mt-3 text-sm text-[var(--text-secondary)]">
        El producto que buscas no está disponible o cambió de enlace.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-5 text-sm font-medium text-[#F2F2F2] transition-colors hover:bg-[var(--brand-primary-hover)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver al catálogo
      </Link>
    </div>
  );
}
