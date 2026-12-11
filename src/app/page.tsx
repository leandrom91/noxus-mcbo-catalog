import { BRAND_CONFIG } from "@/config/brand";
import { listCategories } from "@/modules/catalog/application/list-categories";
import { listProducts } from "@/modules/catalog/application/list-products";
import { CatalogClient } from "@/components/catalog/CatalogClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, categories] = await Promise.all([listProducts(), listCategories()]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      <section className="mb-5 flex flex-col justify-between gap-2 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Catálogo {BRAND_CONFIG.handle}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
            {BRAND_CONFIG.tagline}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <span className="inline-block h-2 w-2 rounded-full bg-[var(--whatsapp-cta)]" />
          <span>Piezas limitadas · Envíos desde Maracaibo</span>
        </div>
      </section>

      <CatalogClient initialProducts={products} categories={categories} />
    </div>
  );
}
