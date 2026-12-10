# NOXUS (`@noxus_mcbo`) — Online Catalog MVP

Mobile-first digital catalog built with **Next.js (App Router)**, **strict TypeScript**, **Tailwind CSS**, and **Zod**, structured around a modular domain architecture (`CatalogRepository`) for immediate **Vercel** deployment and seamless migration to **PostgreSQL** in Phase 2.

> **Language Convention:** All engineering conventions (files, routes, types, enums, comments, SQL, commits, and documentation) are in **English**. User-facing storefront copy and customer WhatsApp/DM order messages are rendered in **Spanish**.

---

## MVP Features

- **Mobile-First Catalog Grid:** 2 columns on mobile and 3–4 columns on desktop with `aspect-[4/5]` product cards.
- **Instant Search, Category Filters & Sorting:** Filter by category (`tees`, `hoodies`, `pants`, `accessories`), search across product attributes, and sort by featured, lowest price, or highest price.
- **Quick View & Product Detail (`/products/[slug]`):** Interactive size/color variant selector with live stock tracking, `Nuevo` / `Destacado` badges, and `Agotado` states.
- **Persistent Order List:** Stored in `localStorage` and Zod-validated on hydration, using deterministic integer-cents subtotal math and `encodeURIComponent`-sanitized WhatsApp / Instagram DM export.
- **Security & Governance:** HTTP security headers in `next.config.ts`, `/api/health` endpoint, Phase 2 PostgreSQL schema in `docs/schema.sql`, and GitHub Actions CI.

---

## Project Structure

```text
├── .github/workflows/ci.yml        # Lint + Typecheck + Build
├── docs/schema.sql                 # Phase 2 PostgreSQL relational schema
├── public/images/products/         # Local 4:5 editorial product assets
├── src/
│   ├── app/
│   │   ├── api/health/route.ts     # Service healthcheck endpoint
│   │   ├── products/[slug]/        # Product detail route
│   │   ├── globals.css             # Design tokens and Tailwind styles
│   │   ├── layout.tsx              # Fonts, SEO metadata, and CartProvider
│   │   └── page.tsx                # Main catalog storefront
│   ├── components/
│   │   ├── catalog/                # Domain-specific catalog components
│   │   └── ui/                     # Reusable UI primitives
│   ├── config/
│   │   └── brand.ts                # Central @noxus_mcbo configuration
│   └── modules/catalog/
│       ├── application/            # Use cases
│       ├── domain/                 # Entities, filter helpers, CatalogRepository
│       ├── infrastructure/         # MockCatalogRepository + seed-products
│       └── schemas/                # Zod validation schemas
├── .env.example
└── next.config.ts
```

---

## Local Quickstart

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure local environment variables:**

   Copy `.env.example` to `.env.local` and set the real `@noxus_mcbo` WhatsApp number:

   ```bash
   cp .env.example .env.local
   ```

3. **Start the development server:**

   ```bash
   npm run dev
   ```

   Visit [http://localhost:3000](http://localhost:3000) and check [http://localhost:3000/api/health](http://localhost:3000/api/health).

4. **Run quality checks before pushing:**

   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

---

## Editing Seed Products

Initial catalog items live in `src/modules/catalog/infrastructure/seed-products.ts` and are validated at startup with `ProductSchema` (Zod).

To add items, adjust prices, or update inventory:
1. Open `src/modules/catalog/infrastructure/seed-products.ts`.
2. Update `priceCents` (integer USD cents, e.g., `3200` = `$32.00`), `variants` (`sku`, `size`, `colorName`, `colorHex`, `stock`), or place real product photography under `public/images/products/`.
3. If serving remote images (e.g., Cloudinary or Supabase Storage), whitelist the hostname in `images.remotePatterns` inside `next.config.ts`.

---

## Vercel Deployment

1. Push your changes to the `main` branch on GitHub.
2. Import the `noxus-mcbo-catalog` repository in [Vercel](https://vercel.com).
3. Under **Settings → Environment Variables**, add the variables from `.env.example`:
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://noxus-mcbo-catalog.vercel.app`)
   - `NEXT_PUBLIC_WHATSAPP_NUMBER` (international digits only, e.g. `584141234567`)
   - `NEXT_PUBLIC_INSTAGRAM_URL` (`https://www.instagram.com/noxus_mcbo/`)
4. Click **Deploy**. Every subsequent push to `main` runs GitHub Actions CI and triggers a Vercel deployment.
