import { BRAND_CONFIG } from "@/config/brand";
import { listCategories } from "@/modules/catalog/application/list-categories";
import { listProducts } from "@/modules/catalog/application/list-products";
import { CatalogClient } from "@/components/catalog/CatalogClient";

export default async function HomePage() {
  const [products, categories] = await Promise.all([listProducts(), listCategories()]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <section className="mb-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-7 sm:px-8 sm:py-10">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-accent)]">
              Catálogo Oficial · {BRAND_CONFIG.location}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              {BRAND_CONFIG.name} ARCHIVE
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {BRAND_CONFIG.tagline} Selecciona tus tallas, arma tu lista de pedido y coordina el
              envío directo por WhatsApp o Instagram DM.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--whatsapp-cta)]" />
            <span>Pedidos activos en Maracaibo y envíos nacionales</span>
          </div>
        </div>
      </section>

      <CatalogClient initialProducts={products} categories={categories} />
    </div>
  );
}
